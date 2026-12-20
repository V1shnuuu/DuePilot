"""Checks the evaluation code itself. The E tables are worked examples, not DuePilot's performance."""
import copy, json, math, random, re
from datetime import date, timedelta
from pathlib import Path
import numpy as np
import pytest
import train

TEXT = (Path(__file__).parent.parent / 'tests/reference.md').read_text(encoding='utf8')
CASES = {m[1]: m[0] for m in re.finditer(r'^#### (E\d+) .*?(?=^#### |\Z)', TEXT, re.S | re.M)}
W = {k: date.fromisoformat(v) for k, v in train.cfg['windows'].items()}


def inputs(text):
    grab = lambda p: [float(x) for x in re.search(p + r' are ([\d., ]+)\.(?: |$)', text)[1].split(',')]
    return grab('scores'), [int(x) for x in grab('binary outcomes')]


def test_all_benchmarks_found():
    assert sorted(CASES) == sorted(f'E{i}' for i in range(1, 11))


@pytest.mark.parametrize('name', sorted(CASES, key=lambda s: int(s[1:])))
def test_benchmark(name):
    text = CASES[name]
    s, y = inputs(text)
    out = train.numeric(y, s)
    assert out['brier'] == pytest.approx(float(re.search(r'probability error is ([\d.]+\d)', text)[1]), abs=5e-6)
    assert np.mean((.3 - np.array(y)) ** 2) == pytest.approx(float(re.search(r'Brier loss is ([\d.]+\d)', text)[1]), abs=5e-6)
    rows = [dict(y=b, model=a, due=0, amount=0, ref=f'{i:02}') for i, (a, b) in enumerate(zip(s, y), 1)]
    checked = 0
    for line in re.findall(r'^\| (First|Score) .*$', text, re.M) and [l for l in text.splitlines() if re.match(r'\| (First|Score) ', l)]:
        c = [x.strip() for x in line.split('|')[1:-1]]
        if c[0].startswith('First'):
            chosen = {r['ref'] for r in train.rank(rows, 'model')[:int(c[0].split()[1])]}
            picked = [r['ref'] in chosen for r in rows]
            m = train.decide(y, picked)
        else:
            m = train.decide(y, [a >= float(c[0].split()[-1]) for a in s])
        show = lambda v: 'Unavailable' if v is None else f'{v:.4f}'
        assert [str(m[k]) for k in ('selected', 'tp', 'fp', 'fn', 'tn')] + [show(m['precision']), show(m['recall'])] == c[1:], c[0]
        checked += 1
    assert checked == 8
    bins = re.findall(r'In bin (\d) of five equal-width bins, (one|\d+) observations? ha\w+ a mean estimate of ([\d.]+) and an observed rate of ([\d.]+\d)', text)
    assert [(b[0], b[1]) for b in out['bins']] == [(int(b[0]), 1 if b[1] == 'one' else int(b[1])) for b in bins]
    for a, b in zip(out['bins'], bins):
        assert a[2] == pytest.approx(float(b[2]), abs=6e-5) and a[3] == pytest.approx(float(b[3]), abs=6e-5)
    if len(set(y)) == 1:
        assert out['ap'] is None


def small(seed=7, mode='main'):
    return list(train.generate(seed, 40, date(2024, 1, 1), date(2025, 12, 1), mode))


def test_generator_repeats_and_varies():
    assert small(7) == small(7)
    assert small(7) != small(8)


def test_snapshots_match_a_slow_reconstruction():
    data = small()
    for target in random.Random(1).sample(data, 60):
        t = target['issue']
        prior = [p for p in data if p['b'] == target['b'] and p['issue'] < t]
        fast = train.features(target, prior, .3)
        known = []
        for p in prior:
            if p['covered'] and p['due'] + timedelta(days=1) <= t:
                by = sum(v for at, _, v in p['alloc'] if at <= p['due'])
                known.append((p['due'], p['ref'], by < p['face'], p['face']))
        known.sort()
        if not known:
            assert fast is None
            continue
        assert fast[0] == pytest.approx(math.log1p(len(known)))
        assert fast[1] == pytest.approx((sum(k[2] for k in known) + 1.5) / (len(known) + 5))
        assert fast[2] == pytest.approx(np.mean([k[2] for k in known[-3:]]))


def test_future_payment_changes_label_not_features():
    data = small()
    target = next(i for i in data if i['covered'] and len([p for p in data if p['b'] == i['b'] and p['issue'] < i['issue']]) > 5)
    prior = [p for p in data if p['b'] == target['b'] and p['issue'] < target['issue']]
    late, paid = copy.deepcopy(target), copy.deepcopy(target)
    late['alloc'] = [(target['due'] + timedelta(days=9), target['due'] + timedelta(days=9), target['face'])]
    paid['alloc'] = [(target['due'], target['due'], target['face'])]
    assert train.features(late, prior, .3) == train.features(paid, prior, .3)
    horizon = target['due'] + timedelta(days=30)
    assert (train.label(late, horizon), train.label(paid, horizon)) == (1, 0)
    assert train.label(late, target['due']) is None


def test_training_rows_ignore_later_outliers():
    data = small()
    bumped = [dict(i, face=i['face'] * 1000, alloc=[(a, b, v * 1000) for a, b, v in i['alloc']]) if i['issue'] >= date(2025, 7, 1) else i for i in data]
    args = (.3, date(2024, 7, 1), date(2025, 7, 1), date(2025, 7, 1), True)
    assert [r['x'] for r in train.rows(data, *args)[0]] == [r['x'] for r in train.rows(bumped, *args)[0]]


def test_windows_are_ordered_and_matured():
    order = list(W.values())
    assert order == sorted(order)
    data = small()
    for r in train.rows(data, .3, W['prior'], W['train'], W['train'], True)[0]:
        assert W['prior'] <= r['issue'] < W['train'] and r['due'] + timedelta(days=1) <= W['train'] and r['b'] % 10


def test_report_matches_artifact():
    root = Path(__file__).parent.parent / 'artifacts'
    import hashlib
    report = json.loads((root / 'report.json').read_text())
    assert report['artifact'] == hashlib.sha256((root / 'weights.json').read_bytes()).hexdigest()
    assert report['source'] == hashlib.sha256((Path(__file__).parent / 'train.py').read_bytes()).hexdigest()
    assert report['stress']['drift']['dayCI'][1] < 0, 'The losing scenario must stay in the report'
    counts = report['test']['counts']
    assert counts['unseenBuyersCovered'] <= counts['unseenInvoicesCovered'] <= counts['covered']
    high, low = report['test']['errors']
    assert high['y'] == 0 and high['place'] <= 5 < high['pool']
    assert low['y'] == 1 and 5 < low['place'] <= low['pool']
