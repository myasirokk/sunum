# AI Presentation Studio · Faz 5

## Yerel kurulum

Node.js 22.13+ ve npm ile proje klasöründe `npm ci` ve ardından `npm run dev` çalıştırın. [Stüdyoyu açın](http://localhost:3000). Sharp kurulumu için platforma özel isteğe bağlı bağımlılıklar etkin olmalıdır.

Anahtarsız kullanımda Türkçe örnek komutları yerel ajan işler. Gemini için `.env.example` dosyasını `.env.local` olarak kopyalayın, `GEMINI_API_KEY` girin ve sunucuyu yeniden başlatın. Modeli `GEMINI_MODEL` ile değiştirebilirsiniz. Google projenizin kota ve ücretlendirme ayarlarını kontrol edin. Gemini 429 yanıtında en fazla iki yeniden deneme yapılır. Sağlayıcı yanıt vermezse yerel demo çalışır.

İsteğe bağlı `UNSPLASH_ACCESS_KEY` ile arama önce Unsplash'a gider. Sonraki kaynaklar Wikimedia Commons ve Openverse'tür. Arama için internet gerekir. Yayından önce kaynak ve lisans bilgilerini kontrol edin. Anahtarlar yalnızca sunucuda kullanılır. Bunları istemci değişkenlerine veya sürüm kontrolüne koymayın.

## Faz 5 · Serbest tuval

Proje bu oturumda hazırlanan Faz 4 kaynaklarına dayanır. GitHub üzerindeki myasirokk/sunum deposuyla güncel farklar doğrulanmadı. Projeyi mevcut değişikliklerinizle birleştirmeden önce kendi dalınızda farkları kontrol edin. Faz 5 yeni paket gerektirmez.

### Kullanım

- Bir slaytın içindeki öğeyi veya sağdaki katman satırını seçin. Sekiz tutamaç dört köşeyi ve dört kenarın ortasını kontrol eder. Taşırken merkez ve kenar hizaları turkuaz gösterilir. Alt tuşu hizalamayı geçici kapatır. Üstteki döndürme tutamacını Shift ile sürüklemek açıyı 15 derecelik adımlara yuvarlar.
- Metne çift tıklayın. Ctrl/⌘ + Enter veya kutunun dışına tıklama kaydeder. Esc değişikliği iptal eder. Sağ panelden değerleri girip Enter ile uygulayabilirsiniz. Metin dar kutuda otomatik küçülür.
- Ok tuşları 1 birim, Shift ile 10 birim taşır. Delete seçimi siler. Ctrl/⌘ + D çoğaltır. Ctrl/⌘ + Z geri alır. Ctrl/⌘ + Shift + Z veya Ctrl/⌘ + Y yineler. Metin alanında tarayıcının standart kısayolları geçerlidir.
- Kilitli öğeyi sağ listeden seçip kilidini açın. Katman numaraları arkadan öne gider. Üstteki katman öndedir. Tüm sayfalara kopyalama diğer slaytlara bağımsız kopyalar ekler. Bir seferde geri alınır. Tekrar uygularsanız yeni kopyalar eklenir.
- İlk ana fotoğraf slaytın tamamına yerleşir. Sonrakiler ayrı öğelerdir. Seçili görseli değiştirmek için aynı türü yükleyin. Aynı türde yeni katman eklemek için önce seçimi kaldırın. Arka plan katmanların altındadır. Tam boy bir fotoğraf veya sahne varsa zemin rengini görmek için onu küçültün ya da silin.

### Anahtarsız komut örnekleri

| Komut | Sonuç |
| --- | --- |
| `metin ekle: Enerji 2030` | Yeni metin açar. |
| `konum 160 200; boyut 720 160; 15 derece döndür` | Seçili katmanı tek adımda düzenler. |
| `katman 2 sağa 40` | İkinci katmanı taşır. |
| `2. sayfaya başlığı 30 derece döndür` | İkinci slaytın başlığını hedefler. |
| `daire ekle #ff9900; boyut 240 240; ortala` | Ortalanmış bir daire oluşturur. |
| `arka plan #0f172a #6336cc` | Gradyan oluşturur. |
| `siyah sahne` | Arka planı siyah yapar. |
| `opaklık 60`, `hareket kar`, `öne getir`, `tüm sayfalara kopyala` | Seçili öğeyi düzenler. |

Tanımlı komutlar tarayıcıda çalışır. Diğer istekler önceki ajan yolunu kullanır. Gemini açıksa edit_layer aracı için katman konumları, tipleri, görsel özellikleri, kimlikleri ve her katmanın en fazla 180 karakterlik metin özeti eklenir. Yüklenmiş medya verileri katman özetinden çıkarılır. Model işlemleri Zod doğrulamasından geçer. Anahtarsız mod her doğal dil ifadesini yorumlamaz.

### Veri ve uyumluluk

Koordinatlar 1280 × 720 tasarım alanındadır. Dönüş merkezi kutunun ortasıdır. Opaklık 0–1 aralığındadır. v3 JSON ve yerel kayıt anahtarı korunur. Katmansız kayıtlar açılırken dönüştürülür. Bir kez oluşan katmanlar tekrar üretilmez. Bağlı ana görsel ve logo verileri üst düzey imageUrl ve logoUrl alanlarında tek kopya saklanır. Eski alanlara sığmayan metinler layers içinde korunur. Faz 4 ile yeniden kayıt almak yeni katmanları silebileceğinden önce JSON yedeği indirin.

Katman sayısı için özel bir üst sınır yoktur. Faz 4’ün 12 slayt sınırı, cihazın depolama kapasitesi, 128 MiB yedek içe aktarma sınırı ve oturum başına son 80 düzenleme adımı geçerlidir. Her metin kutusu en çok 20.000 karakter alır. Geçmiş sayfa yenilendiğinde sıfırlanır. PDF ve PPTX hareketleri statik gösterir. PPTX yazı ölçüleri görüntüleyiciye göre farklılaşabilir.

## Faz 4 · Web yayını

### Vercel Hobby

1. Kişisel, ticari olmayan kullanım için [Hobby planının](https://vercel.com/docs/plans/hobby) ve [fiyatlandırmanın](https://vercel.com/pricing) güncel koşullarını kontrol edin. Ücretli aboneliğe veya şirket kullanımına geçmeden önce uygun planı seçin. Vercel, Gemini, Redis ve mağaza hesaplarının kota ve ücretleri ayrıdır.
2. Node.js 24 ile `npm ci`, `npm run typecheck` ve `npm run build --webpack` çalıştırın. Build betiğinde Webpack seçilidir. npm ek bayrağı tanımadığını bildirirse `npm run build` aynı üretim derlemesini çalıştırır.
3. ZIP’i açın. `package.json` dosyasının bulunduğu klasörü kişisel GitHub deponuza gönderin. Anahtarları, yerel ortam dosyalarını, sertifikaları, imzalama anahtarlarını, node_modules, .next ve www klasörlerini eklemeyin. Mobil proje oluşturduysanız yerel imzalama ayarlarını da hariç tutun.
4. Vercel panelinde **Add New → Project → Import** ile depoyu seçin. Kök dizini package.json konumuna, framework ayarını Next.js’e ve Node sürümünü 24.x’e getirin. Kurulum komutu `npm ci`, derleme komutu `npm run build` olsun. Çıktı dizini varsayılan kalsın. Next.js API rotaları ve Sharp sunucuda çalışır.
5. **Settings → Environment Variables** bölümünde aşağıdaki değişkenleri gereken ortama ekleyin. Önizleme ve üretim için ayrı erişim bilgileri tercih edin. Değişikliklerden sonra yeniden dağıtın. Anahtarsız başlangıçta yerel ajan devreye girer.
6. **Deploy** sonrasında verilen HTTPS adresini açın. “2. sayfaya kar ekle” komutunu, logo yüklemeyi, JSON indirmeyi ve PPTX aktarımını deneyin. Üretim alan adını değiştirmeden önce JSON yedeği alın. Tarayıcı kayıtları her alan adında ayrıdır.
7. Uygulama dosya sınırı 5 MiB’dir. [Vercel Functions](https://vercel.com/docs/functions/limitations) varsayılan istek gövdesini 4,5 MB ile sınırlar. Multipart ek yükü için web testlerinde 4 MB veya daha küçük dosya seçin. Bu projede büyük gövde seçeneği açılmamıştır.

| Sunucu değişkeni | Kullanım |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini erişimi ve isteğe bağlı model adı |
| `UNSPLASH_ACCESS_KEY` | Unsplash görsel araması |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | İsteğe bağlı paylaşımlı sayaç. Yazma yetkili REST anahtarı gerekir. |
| `ENABLE_MOBILE_CORS` | Yerel Capacitor istemcisi için true yapın. Web kullanımında varsayılan false yeterlidir. |

Gizli değerleri NEXT_PUBLIC_ değişkenlerinde, mobil meta etiketlerinde, capacitor.config.ts içinde veya depoda tutmayın. Herkese açık sürümde erişim kontrolü ve harcama sınırları uygulayın. IP kotası kullanıcı doğrulaması sağlamaz.

### Kota ve kalıcılık

- [Upstash REST](https://upstash.com/docs/redis/features/restapi) ayarlarının ikisi de varsa uygulama tek EVAL komutuyla sayacı artırır ve ilk istekte 60 saniyelik süre başlatır. Anahtarda uç nokta adı ve IP adresinin SHA-256 özeti kullanılır. Ajan için 20, yükleme için 30 istek hakkı vardır. 429 yanıtındaki Retry-After saniye cinsindendir.
- Ayarlar yoksa veya servis hata verirse süreç belleğine geçilir. Harici istek için bekleme sınırı 1,8 saniyedir. Yerel sayaçlar süreçler arasında paylaşılmaz, yeniden başlatmada silinir. Kesinti sırasında toplam istek sayısı hedef kotayı aşabilir. Vekil sunucunuz istemciden gelen X-Forwarded-For ve X-Real-IP değerlerini gerçek adresle değiştirmelidir. Adres yoksa ortak yerel sayaç kullanılır.
- Sunum `ai-presentation-studio:deck:v3` anahtarına yazılır. İlk açılışta v3 yoksa doğrulanmış v2 kaydı alınır. Yeni kayıt yazıldıktan sonra değişmemiş v2 kopyası kaldırılır. Kota dolduğunda üst çubuktaki uyarıyı takip edin. Sekmeyi kapatmadan **JSON indir** ile yedek alın. Yer açtıktan sonra gerekirse **Geri yükle** ile dosyayı seçin.

### PWA

Üretim derlemesini HTTPS veya localhost üzerinde açın. Chrome’un uygulama yükleme seçeneğini ya da iOS Safari’de **Paylaş → Ana Ekrana Ekle** işlemini kullanın. Manifest, standart ve maskelenebilir PNG simgeleri, Apple dokunma simgesi ve güvenli alan boşlukları dahildir. Service worker yalnızca bağlantı uyarısını önbelleğe alır. Sunum verilerini veya API yanıtlarını önbelleğe almaz. Web uygulamasının ilk açılışı ve yenilenmesi bağlantı gerektirir.

## MacBook Air M4 ile mobil hazırlık

[Capacitor 8 ortam kurulumu](https://capacitorjs.com/docs/v8/getting-started/environment-setup) için Apple Silicon uyumlu Node.js 24, Xcode 26 veya üzeri ve Android Studio 2025.2.1 veya üzeri kullanın. Xcode’u ilk kez açıp araç ve simülatör kurulumunu tamamlayın. Android Studio SDK Manager üzerinden SDK Platform 36, Platform Tools, Build Tools ve ARM64 emülatör görüntüsünü kurun. Android Studio’nun gömülü JDK’sını kullanın.

### Yerel arayüz ve HTTPS sunucu

1. Önce web dağıtımını tamamlayın. Sunucuda `ENABLE_MOBILE_CORS=true` ayarlayıp yeniden dağıtın. İzin verilen WebView kaynakları `capacitor://localhost` ve `https://localhost` ile sınırlıdır. CORS bir erişim yetkilendirmesi değildir.
2. Kök dizindeki `capacitor.config.ts` içinde `com.example.aipresentationstudio` örneğini size ait kalıcı paket kimliğiyle değiştirin. Android ve iOS projelerini bu adımdan sonra oluşturun.
3. Terminalde proje dizininde aşağıdaki komutları çalıştırın. Örnek adresi kendi HTTPS kök adresinizle değiştirin. MOBILE_API_ORIGIN herkese açık bir adrestir, parola veya erişim kodu içeremez.

```sh
npm ci
unset CAP_SERVER_URL
export MOBILE_API_ORIGIN=https://uygulamaniz.vercel.app
npm run mobile:build
npx cap add android
npx cap add ios
npx cap sync
```

`mobile:build` aynı React editörünü ve Tailwind stillerini www dizinine derler. Next.js sunucusu, Sharp ve API anahtarları mobil pakete girmez. Komutlar ve yüklemeler HTTPS sunucusuna gider. Platform ekleme komutlarını her platform için bir kez çalıştırın. Sonraki arayüz değişikliklerinde **aynı terminalde** `npm run mobile:build` ve `npx cap sync` yeterlidir. Yeni terminalde MOBILE_API_ORIGIN değerini tekrar tanımlayın.

- **Android** — `npx cap open android` çalıştırın. Gradle eşitlemesi bitince emülatör veya cihazda Run ile deneyin. Sürüm kodunu artırıp Generate Signed Bundle / APK ile imzalı AAB üretin. Anahtar deposunu güvenli bir yerde yedekleyin. Play Console iç test kanalında doğrulayın.
- **iOS** — `npx cap open ios` çalıştırın. Signing & Capabilities altında Team, Bundle Identifier, Version ve Build alanlarını doğrulayın. Simülatör ve cihaz testinden sonra Product → Archive ve Distribute App ile App Store Connect’e gönderin. TestFlight üzerinden test edin.
- **Uzak önizleme** — Sadece güvendiğiniz geliştirme dağıtımı için, yerel derleme sonrasında `CAP_SERVER_URL=https://uygulamaniz.vercel.app npx cap sync` çalıştırın. Bu mod [server.url](https://capacitorjs.com/docs/v8/config) kullanır. Üretim için `unset CAP_SERVER_URL`, ardından yerel derleme ve `npx cap sync` çalıştırın. Oluşan iki capacitor.config.json dosyasında server.url bulunmadığını kontrol edin. Uzak önizleme ve yerel paket farklı depolama alanları kullanır.
- **Mağaza kontrolü** — `public/icons/app-1024.png` başlangıç görselidir. Native simge ve açılış ekranlarını Xcode ve Android Studio içinde markanıza göre hazırlayın. Dosya indirme, paylaşım, yazdırma, geri düğmesi, güvenli alanlar ve izinleri gerçek cihazda deneyin. WebView, tarayıcıdaki indirme veya yazdırma davranışını sunmuyorsa ilgili yerel paylaşım, dosya ve baskı entegrasyonlarını tamamlayın. Gizlilik politikası, mağaza veri beyanları, ekran görüntüleri, geliştirici hesapları ve imzalama size aittir. [Apple inceleme kurallarını](https://developer.apple.com/app-store/review/guidelines/) ve [Google Play politikalarını](https://play.google.com/about/developer-content-policy/) yayın öncesi inceleyin.

### Abonelik ve IAP tasarımı

Bu fazda ödeme alınmaz. Planlanan entegrasyonda kullanıcı hesabını kalıcı bir sunucu kimliğine bağlayın. [StoreKit](https://developer.apple.com/in-app-purchase/) ve [Google Play Billing](https://developer.android.com/google/play/billing/security) ürünlerini ortak plan kimlikleriyle eşleştirin. Mobil istemci satın almayı başlatır. Sunucu Apple imzalı işlem bilgisini veya Google satın alma tokenini doğrular, hesap ve ürün eşleşmesini denetler ve aynı işlem için yalnız bir hak tanımlar. Google satın alma onayını doğrulamadan sonra gerçekleştirin.

Yenileme, iptal, ödemesiz süre, iade ve geri alma olaylarını App Store Server Notifications ve Google Real-time Developer Notifications ile işleyin. Tekrarlanan bildirimleri ayıklayın, mağaza durumuyla uzlaştırın. Satın alımları geri yükleme ve abonelik yönetimi sunun. Plan hakkını ve kullanım limitlerini sunucuda denetleyin. localStorage veya JSON yedeği ücretli hak veremez. TestFlight sandbox ve Play lisans testlerini tamamlayın. Ücretli yayın öncesi ülke, mağaza ve barındırma planı koşullarını doğrulayın.

## Faz 4 testleri

1. `npm run build --webpack` ve `npm start` sonrası manifest ve simgeleri kontrol edin. Sayfayı bir kez açın, çevrimdışı yenilemede bağlantı uyarısını doğrulayın.
2. Faz 3 kaydıyla açın. Başlık ve seçili slaytın taşındığını doğrulayın. Depolama kotasını dolu simüle edip kırmızı uyarıyı ve JSON yedeklemeyi deneyin.
3. Tarayıcı geliştirici araçlarında bir baskı slaytından SVG, başlık veya vurgu öğesini kaldırın. PPTX dışa aktarımında varsayılan arka plan ve başlığın korunmasını kontrol edin.
4. Redis kapalıyken ve geçerli REST ayarlarıyla kota testini tekrarlayın. Erişilemeyen sağlayıcıda bellek sayacının devreye girdiğini doğrulayın.
5. Yerel ve uzak mobil modları ayrı ayrı deneyin. Mağaza için yerel moda geri dönün ve üretilen yapılandırmayı kontrol edin.

## Faz 3 testleri

1. **Sunum** — Örnek sunumun ilk slaytına bulut, ikinciye kar ekleyin. “Sunumu başlat” seçili slaytı açar. Sağ ve sol oklarla ilerleyip geri dönün. Geçişleri ve efektleri kontrol edin. Esc ile düzenleyiciye dönün. Tarayıcı tam ekrana izin vermezse sunum pencereyi kaplar. Hareketi azalt seçeneği açıksa animasyonlar durur.
2. **JSON** — Cihazdan logo ve fotoğraf yükleyin. İkinci slayttayken “JSON indir” ile sunum.json dosyasını alın. Sunumu sıfırlayıp “Geri yükle” ile dosyayı seçin ve onaylayın. Slayt sırası, seçili sayfa, efektler, metin ve yüklenen dosyalar geri gelmeli. Bozuk JSON, 128 MiB üzerinde dosya, geçersiz slayt veya hatalı seçim reddedilir. Geçerli sunum korunur. Faz 2 yerel kaydı ile sürüm 3 yedekleri desteklenir. Yedek sohbeti ve API anahtarlarını içermez. Harici görseller URL olarak saklanır.
3. **Yazdır / PDF** — Baskı penceresinde PDF olarak kaydetmeyi seçin. Kenar boşluklarını ve üst-alt bilgileri kapatın, arka plan grafiklerini açın. CSS sayfa boyutunu destekleyen tarayıcıda her slayt 16:9 ayrı bir sayfadır. Editör ve sohbet görünmemeli. Diğer yazıcılarda yatay yön ve sayfaya sığdırma seçin.
4. **PPTX indir** — sunum.pptx dosyasını PowerPoint veya LibreOffice Impress ile açın. Slayt sırasını, 16:9 oranını, logo ve arka planları kontrol edin. Başlık ve maddeleri ayrı metin kutularında düzenleyin. PDF ve PPTX statiktir. Animasyonlar sunum modunda oynar. Harici görsellerin PPTX içine gömülmesi için sunucu tarayıcıya CORS izni vermelidir. Alınamayan görsellerin slayt numaraları bildirilir. Arka plan yoksa manzara kullanılır. İlgili görseli cihazdan yükleyip tekrar deneyebilirsiniz.
5. **Görsel boyutu** — Ayrıntılı bir fotoğraf yükleyin. Her çözünürlükte WebP kalitesi sırasıyla 82, 68 ve 55 olarak denenir. İlk uygun çıktı döner. Ancak üçü de bütçeyi aşarsa daha küçük çözünürlüğe geçilir.
6. **Ajan** — Anahtar yokken ve geçersiz bir geliştirme anahtarıyla “2. slayta kar ekle” komutunu deneyin. HTTP hatası, bozuk JSON, boş aday, geçersiz veya eksik araç yanıtında yerel demo devreye girer. Kota ve arama testleri aşağıdadır.

JSON, yazdırma ve PowerPoint işlemleri tarayıcıda gerçekleşir. PptxGenJS yalnızca PPTX istendiğinde yüklenir. Dışa aktarım için API anahtarı veya ücretli servis gerekmez.

## Arama sınırları ve yanıtlar

Her komutta aynı slayta ilk arama uygulanır. En çok dört farklı geçerli slayt için arama yapılır. Yeni komut kotayı yeniler. Sonuç alınamaması hakkı geri vermez. Aynı aramanın yedek sağlayıcılara geçmesi yeni bir hak tüketmez. HTTPS adresini doğrudan atamak arama sayılmaz. Aşağıdaki N, hedef slaytın numarasıdır.

- Hedef yoksa “N. slayt bulunamadı.” Bu işlem kotaya girmez.
- Aynı hedef tekrarlandığında “N. slayt için yinelenen arama atlandı.”
- Dört farklı hedefin ardından “N. slayt atlandı. Komut başına 4 görsel arama sınırına ulaşıldı.”
- Başarılı aramada “N. slayta görsel eklendi.”
- Sonuç yoksa “N. slayt için görsel bulunamadı. Arka plan korundu.”

## Faz 2 testleri

1. **Derleme** — `npm run typecheck` ve `npm run build --webpack` çalıştırın. Webpack zaten build betiğinde seçilidir. npm sürümü ek bayrak uyarısı verirse aynı derlemeyi `npm run build` ile başlatabilirsiniz. Üretim sürümünü `npm start` ile açın.
2. **Hedefleme** — Anahtarsız modda “Enerji hakkında 5 slayt hazırla” yazın. İlk slayt seçiliyken “5. sayfaya başlık: Kış; 5. slayta kar ekle” gönderin. Beşinci slaytta Kış başlığı ve kar görünmeli. “2. slayta bulut ekle” komutu yalnızca ikinci slaytı değiştirmeli. “9. sayfaya kar ekle” hata mesajı vermeli.
3. **Arama** — “5. sayfaya dağ görseli ekle” komutunu deneyin. Sonra tek mesajda “1. slayta görsel: deniz; 1. sayfaya görsel: göl; 2. slayta görsel: çam; 3. slayta görsel: dağ; 4. slayta görsel: güneş; 5. slayta görsel: orman” gönderin. İlk slayt için yalnızca deniz aranır. Beşinci farklı arama hedefi atlanır. Sonuçsuz arama da kotaya dahildir. Önceki görsel başarısız aramada korunur.
4. **Dosyalar** — Fotoğraf ve logo alanlarına sırayla JPG, PNG ve WebP yükleyin. Değiştirme ve kaldırmayı deneyin. 5 MiB üstü dosya, SVG ve sahte PNG reddedilmeli. “Logo: https://example.invalid/logo.png” ve “Görsel: https://example.invalid/image.png” komutlarında kırık logo gizlenmeli, arka planda manzara kalmalı.
5. **Kalıcılık** — Başlığı, satır başına bir madde olacak şekilde metni, animasyonu, temayı ve yerleşimi değiştirin. Logo ve fotoğraf ekleyip sohbetten “Bulut ekle” gönderin. Sayfayı yenileyince aynı slayt, dosyalar ve düzenlemeler geri gelmeli. “Yeni sunum / Sıfırla” işlemini önce iptal edin, sonra onaylayın. Yenilemede tek bir başlangıç slaytı kalmalı.
6. **Kota** — Temiz bir sunucu sürecinde aynı IP üzerinden 60 saniye içinde 21 POST isteği gönderin. İlk 20 istekten sonra /api/agent 429 ve Retry-After döndürür. Süre dolunca yeniden çalışır. /api/upload için ayrı kota dakikada 30 istektir.

## Veri ve çalışma sınırları

- POST /api/agent JSON olarak prompt, slides ve sıfır tabanlı index bekler. Araçların slide alanı 1 tabanlıdır. Yanıt slides, index, provider, message ve replaced içerir. Yeni sunum öncekinin yerini alır. Sınır 12 slayt, 90 karakter başlık, her biri 110 karakterlik 5 maddedir.
- Faz 1 slaytları geçerlidir. theme (ocean, plum), layout (center, bottom) ve overlay isteğe bağlıdır. overlay verilirse animation üzerinde önceliklidir. Efekt seçimi bu geçersiz kılmayı temizler. Efektler none, snow, clouds ve fade değerlerini alır.
- POST /api/upload multipart/form-data içinde file ve field (logoUrl veya imageUrl) bekler. Dosya boyutu, imza, MIME ve çözümleme denetlenir. En fazla 25 megapiksellik sabit görüntüler metadata olmadan WebP biçimine çevrilir. Logo 48 KiB, fotoğraf 180 KiB çıktı bütçesine sığacak şekilde küçültülür. Sunucu dosyayı kalıcı tutmaz. Yanıt url alanında bir veri adresi döndürür.
- Sunum ve seçili slayt bu tarayıcıda localStorage içinde saklanır. Sohbet geçicidir. Depolama engellenirse veya kota dolarsa üst çubuk uyarır. Site verilerini silmek sunumu da siler. Cihazdan yüklenen görseller ajan isteklerine eklenmez. Gemini açıksa komut ve slayt metinleri sağlayıcıya iletilir.

## Doğrulama kapsamı

Temiz kurulum, tip kontrolü ve Webpack derlemesi geçti. Chromium üzerinden tam ekran, son slayttan geri dönüş, Esc, JSON geri yükleme ve bozuk dosya reddi sınandı. PDF ve PPTX dosyalarında sayfa sayısı ve metinler kontrol edildi. PPTX dosyası programatik olarak okundu. Masaüstü PowerPoint görünümü ayrıca doğrulanmadı. Üç WebP kalite düzeyi de test edildi. Çoklu Gemini çağrıları ve görsel arama sınırları simüle edilmiş sağlayıcı yanıtlarıyla test edildi. Canlı sağlayıcı hesabı kullanılmadı.

Faz 4 için Chromium üzerinde manifest, simge ölçüleri, bağlantı uyarısı, v2 kayıt taşıma, kota uyarısı, eksik DOM öğeleriyle PPTX ve mobil web paketi sınandı. Upstash yanıtları simüle edildi. Android ve iOS proje üretimi denendi. Vercel dağıtımı, fiziksel cihazda derleme, imzalama, mağaza gönderimi ve satın alma entegrasyonu yapılmadı.

## Kısa test listesi

1. v3 JSON ve eski yerel kaydı açın. Başlık, maddeler, logo, fotoğraf, kaynak, tema ve efektleri kontrol edin. Yenilemede katman sayısı değişmemeli.
2. Bir metni çift tıklayıp düzenleyin. Esc ile iptali ve Ctrl/⌘ + Enter ile kaydı deneyin.
3. Döndürülmüş öğeyi sekiz tutamaçtan boyutlandırın. Taşıma sırasında hizalama çizgilerini, Alt ile serbest taşımayı ve Shift ile açıyı kontrol edin.
4. Kilitlemeyi, katman sırasını ve tüm sayfalara kopyalamayı deneyin. Geri al ve yinele ile kopyalar birlikte değişmeli.
5. Bir katmanı komutla değiştirin. Başlık komutu sonrasında diğer katmanların koordinatları korunmalı. JSON yedeğini tekrar açın ve sunum, PDF, PPTX çıktılarını karşılaştırın.
