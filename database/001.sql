CREATE TABLE tenant(t TEXT PRIMARY KEY, clock INTEGER NOT NULL, rev INTEGER DEFAULT 1, version INTEGER DEFAULT 1, created INTEGER, closed INTEGER DEFAULT 0, mode TEXT);
CREATE TABLE membership(t TEXT REFERENCES tenant, actor TEXT, role TEXT CHECK(role IN ('owner','operator')), rev INTEGER DEFAULT 1, PRIMARY KEY(t,actor));
CREATE TABLE staff(token TEXT PRIMARY KEY, t TEXT, actor TEXT, expires INTEGER, FOREIGN KEY(t,actor) REFERENCES membership);
CREATE TABLE policy(t TEXT PRIMARY KEY REFERENCES tenant, opens TEXT, closes TEXT, slot TEXT, paused INTEGER, rev INTEGER);
CREATE TABLE customer(t TEXT REFERENCES tenant, buyer TEXT, name TEXT, alias TEXT, consent INTEGER, rev INTEGER DEFAULT 1, PRIMARY KEY(t,buyer));
CREATE TABLE invoice(t TEXT,ref TEXT,buyer TEXT,issue TEXT,due TEXT CHECK(due>=issue),face INTEGER CHECK(face BETWEEN 1 AND 100000000000),currency TEXT CHECK(currency='INR') DEFAULT 'INR',seen INTEGER,coverage INTEGER,rev INTEGER DEFAULT 1,void INTEGER DEFAULT 0,batch TEXT,PRIMARY KEY(t,ref),FOREIGN KEY(t,buyer) REFERENCES customer);
CREATE INDEX aging ON invoice(t,due,ref); CREATE INDEX buyer_dates ON invoice(t,buyer,due);
CREATE TABLE allocation(t TEXT,ref TEXT,settlement TEXT,amount INTEGER CHECK(amount>0),at INTEGER,seen INTEGER,origin TEXT,receipt TEXT, PRIMARY KEY(t,settlement),UNIQUE(t,receipt),FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE INDEX sums ON allocation(t,ref,at);
CREATE TRIGGER amount_guard BEFORE INSERT ON allocation WHEN NEW.amount+coalesce((SELECT sum(amount) FROM allocation WHERE t=NEW.t AND ref=NEW.ref),0)>(SELECT face FROM invoice WHERE t=NEW.t AND ref=NEW.ref) BEGIN SELECT raise(ABORT,'allocation exceeds outstanding'); END;
CREATE TABLE forecast(t TEXT,ref TEXT,cutoff INTEGER,version TEXT,digest TEXT,facts TEXT,signal REAL,status TEXT,PRIMARY KEY(t,ref),FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE TABLE hold(t TEXT,id TEXT,ref TEXT,kind TEXT,untilDate TEXT,created INTEGER,resolved INTEGER,disposition TEXT,PRIMARY KEY(t,id),FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE INDEX holds ON hold(t,ref,resolved);
CREATE TABLE audit(seq INTEGER PRIMARY KEY AUTOINCREMENT,t TEXT REFERENCES tenant,ref TEXT,actor TEXT,kind TEXT,reason TEXT,at INTEGER);
CREATE INDEX stream ON audit(t,ref,at,seq);
CREATE TABLE commands(t TEXT REFERENCES tenant,actor TEXT,op TEXT,key TEXT,digest TEXT,result TEXT,PRIMARY KEY(t,actor,op,key));
CREATE TABLE draft(t TEXT REFERENCES tenant,id TEXT,actor TEXT,op TEXT,digest TEXT,data TEXT,expires INTEGER,consumed INTEGER DEFAULT 0,PRIMARY KEY(t,id));
CREATE TABLE batch(t TEXT REFERENCES tenant,id TEXT,inserted INTEGER,skipped INTEGER,at INTEGER,digest TEXT,PRIMARY KEY(t,id));
CREATE TABLE job(t TEXT,id TEXT,ref TEXT,series TEXT,slot TEXT,nominal INTEGER,at INTEGER,approved INTEGER,amount INTEGER,invoiceRev INTEGER,policyRev INTEGER,contactRev INTEGER,body TEXT,state TEXT,reason TEXT,lease TEXT,untilReal INTEGER,retry INTEGER DEFAULT 0,attempts INTEGER DEFAULT 0,completed INTEGER,PRIMARY KEY(t,id),FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE UNIQUE INDEX active_slot ON job(t,ref,slot) WHERE state IN ('planned','leased','deferred','delivered');
CREATE INDEX work ON job(state,at,t);
CREATE TABLE delivery(t TEXT,job TEXT,ref TEXT,buyer TEXT,alias TEXT,body TEXT,at INTEGER,id TEXT,PRIMARY KEY(t,id),UNIQUE(t,job),FOREIGN KEY(t,job) REFERENCES job,FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE INDEX cooldown ON delivery(t,buyer,at);
CREATE TABLE access(t TEXT,id TEXT,ref TEXT,amount INTEGER,expires INTEGER,revoked INTEGER,PRIMARY KEY(t,id),FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE TABLE payer(token TEXT PRIMARY KEY,t TEXT,grantId TEXT,expires INTEGER,receipt TEXT,FOREIGN KEY(t,grantId) REFERENCES access);
CREATE TABLE intent(t TEXT,id TEXT,ref TEXT,grantId TEXT,provider TEXT,method TEXT,amount INTEGER CHECK(amount>0),state TEXT,at INTEGER,expires INTEGER,settlement TEXT,PRIMARY KEY(t,id),UNIQUE(t,provider),FOREIGN KEY(t,grantId) REFERENCES access,FOREIGN KEY(t,ref) REFERENCES invoice);
CREATE UNIQUE INDEX one_pending ON intent(t,ref) WHERE state='pending';
CREATE TABLE notification(t TEXT REFERENCES tenant,id TEXT,digest TEXT,settlement TEXT,ref TEXT,intent TEXT,amount INTEGER,currency TEXT,at INTEGER,seen INTEGER,result TEXT,PRIMARY KEY(t,id));
CREATE TABLE exception(t TEXT REFERENCES tenant,id TEXT,ref TEXT,event TEXT,reason TEXT,at INTEGER,disposition TEXT,PRIMARY KEY(t,id));
CREATE TABLE pulse(id INTEGER PRIMARY KEY,at INTEGER,handled INTEGER,errors INTEGER);
CREATE TABLE throttle(bucket TEXT PRIMARY KEY,n INTEGER);
CREATE VIEW ledger AS SELECT i.*,c.name,c.alias,c.consent,c.rev contactRev,
 i.face-coalesce((SELECT sum(a.amount) FROM allocation a WHERE a.t=i.t AND a.ref=i.ref),0) remaining,
 EXISTS(SELECT 1 FROM intent p WHERE p.t=i.t AND p.ref=i.ref AND p.state='pending') pending,
 f.cutoff,f.signal,f.status,f.version modelVersion FROM invoice i JOIN customer c USING(t,buyer) LEFT JOIN forecast f USING(t,ref);
PRAGMA user_version=1;
