-- Kilerim hesap veritabanı (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS kullanicilar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kullanici_adi TEXT NOT NULL UNIQUE COLLATE NOCASE,
  hesap_uuid TEXT UNIQUE,     -- mağaza satın alımını hesaba bağlar (Apple appAccountToken / Google hesap kimliği)
  sifre_hash TEXT NOT NULL,
  tuz TEXT NOT NULL,
  olusturma TEXT NOT NULL,
  deneme_bitis TEXT,          -- 30 günlük Pro denemesinin bittiği an (ISO)
  pro_bitis TEXT,             -- Senin verdiğin ya da satın alınan Pro'nun bittiği an; 'sinirsiz' = ömür boyu
  pro_kaynak TEXT,            -- 'yonetim' | 'app_store' | 'google_play'
  not_yonetim TEXT,
  hatali_giris INTEGER NOT NULL DEFAULT 0,
  kilit_bitis TEXT
);

CREATE TABLE IF NOT EXISTS cihazlar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  cihaz_id TEXT NOT NULL,
  cihaz_adi TEXT,
  token_hash TEXT NOT NULL UNIQUE,
  olusturma TEXT NOT NULL,
  son_gorulme TEXT NOT NULL,
  UNIQUE (kullanici_id, cihaz_id)
);

-- Aynı telefonla tekrar tekrar kayıt olup deneme süresini uzatmayı önler
CREATE TABLE IF NOT EXISTS deneme_cihazlari (
  cihaz_id TEXT PRIMARY KEY,
  kullanici_id INTEGER,
  tarih TEXT NOT NULL
);

-- Hesabın iki cihazı arasında eşitlenen liste (SABLON eşitleme biçimi)
CREATE TABLE IF NOT EXISTS veriler (
  kullanici_id INTEGER PRIMARY KEY REFERENCES kullanicilar(id) ON DELETE CASCADE,
  icerik TEXT NOT NULL,
  guncelleme TEXT NOT NULL
);

-- Mağaza satın alımları: bir satın alma yalnızca bir hesaba bağlanır
CREATE TABLE IF NOT EXISTS satin_almalar (
  kimlik TEXT PRIMARY KEY,    -- 'ios:<originalTransactionId>' | 'android:<orderId>'
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
  urun TEXT NOT NULL,
  tarih TEXT NOT NULL,
  ortam TEXT,
  kayit TEXT NOT NULL
);
