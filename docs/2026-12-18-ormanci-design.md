# Ormancı: tasarım

## Amaç ve neden
"Ağaç kes, sat, makine aç, büyü" türünde, reklamlardaki gibi görünen 3D bir mobil büyütme oyunu. Kullanıcı türü sevdiği için istiyor. Önce kendisi telefonda oynayacak, beğenirse ileride mağazaya çıkacak. Başarı ölçütü şu: oynarken "bir yükseltme daha alayım" hissi vermesi ve göze güzel görünmesi.

## Hedefler
- Yukarıdan çapraz bakan, karakteri takip eden kamerası olan 3D görünüm. Gölgeli, yumuşak renkli, reklamlardaki stilize 3D gibi.
- Ekranı sürükleyerek yürüme (sanal joystick), bilgisayarda WASD.
- Elinde balta olan karakter. Durunca yakındaki ağaca ya da ayıya otomatik vuruyor.
- Ağaçtan odun, ayıdan et düşüyor. Ayılar ormanda dolaşıyor, yaklaşınca saldırıyor. Karakterin canı var, ölürse kısa süre sonra kampta yeniden doğuyor ve sırtındakileri kaybediyor.
- Malzemeler sırtta görünür şekilde üst üste diziliyor ve çanta kapasitesi sınırlı.
- Üretim: testere odunu kalasa, ızgara çiğ eti pişmiş ete çeviriyor.
- Ayrı tezgâhlar: odun, kalas, pişmiş et. Müşteriler gelip ilgili tezgâhta sıraya giriyor, ürün varsa alıp para bırakıp gidiyor.
- Açılış alanları: üstüne basınca para akar, dolunca bina, makine ya da işçi açılır.
- Sürekli gelişme: balta hasarı, çanta, hız, can, makine hızı, tezgâh fiyatı ve işçiler (oduncu, avcı, kasiyer) seviye atlar. Yeni orman bölgeleri açıldıkça daha güçlü ayılar gelir.
- İlerleme cihazda kayıtlı kalır.

## Hedef olmayanlar (şimdilik)
- Mağaza yayını, reklam ve uygulama içi satın alma.
- Çok oyunculu oyun, hikâye, ses tasarımının ötesine geçen müzik.

## Kaçınılacaklar
- Telefonda takılan bir oyun. Orta seviye bir telefonda akıcı çalışmalı.
- Var olan belirli bir oyunun kopyası. Tür aynı, isim, görsel ve düzen bize ait.

## Kısıtlar
- Telefon tarayıcısında çalışmalı ve link ile açılabilmeli (claude.ai Artifact). Harici kaynaklar yalnızca izin verilen CDN'lerden yüklenebiliyor. Modeller sayfayla birlikte yayınlanan dosyalar olmalı.
- Toplam boyut makul tutulmalı: model ve dokular birkaç MB.

## Yaklaşımlar
1. **Three.js, tarayıcıda (seçilen):** Link ile anında oynanır ve hızlı geliştirilir. Ileride Capacitor ile uygulamaya çevrilebilir.
2. Unity: Mağaza için standart araç. Ama kurulum gerektiriyor ve kullanıcı her değişikliği geç görür.
3. Godot: Unity ile aynı sorunlar.

Kullanıcı 3D'yi seçti. Nasıl yapılacağını bana bıraktı ve gerekli her şeyi bulup kullanmama izin verdi.

## Kullanıcının kararları
- 3D, reklam oyunu tarzında.
- Ayılar, balta, et. Her ürünün ayrı satış yeri. Sürekli gelişme. Müşteriler.
- Gerekli varlıkları (CC0 3D modeller) bulup kullanma izni.

## Geliştiriciye kalanlar
- Kesin fiyat ve ekonomi dengesi, harita yerleşimi, ayı davranış ayrıntıları.
- Model paketi seçimi: CC0 lisanslı olması gerekiyor (Quaternius, Kenney veya Poly Pizza CC0).
