// Turkish letters, for the parts of the group that write Turkish (TRAP_LANGUAGE=tr). They
// have the form of letters.js. In Turkish the ending of a name follows its vowels:
// "Mersin'de", but "Samsun'da". Names are filled in later, so none may carry an ending
// here, and no "da" or "mi" may follow one, as they do the same: "Yılmaz da", "Demir de".
// A word that takes the ending comes after the name: "{town} ofisinde", "{who} ile".
import { list } from './letters.js';

const words = (s) => s.trim().split(/\s+/);

const AFFAIRS = {
  access: list(`
Hafta sonu vardiyası için erişim
{town} ofisindeki hafta sonu vardiyası {sys} sistemine giremiyor. Yeni hesaplar çalışmadan eskileri kapatılmış.
Eski hesapların pazartesiye kadar açık kalmasını istedim, {who} ilgileniyor. O vardiyada kaç kişi var?
Üç kişi. İkisi sabahtan beri girebiliyor, üçüncüden hâlâ kimseye ulaşmayan bir kod isteniyor.
Kod eski telefon numarasına gidiyor. Yenisini yazarsan beş dakikada hallederim.
Numarayı kısa mesajla attım. {who} altıya kadar orada, deneyebilir.

Ortak parola yine ortaya çıktı
{town} ofisinde iki kişi {sys} sistemine aynı parolayla giriyor, çünkü ikinci hesap hiç açılmamış.
Bu böyle devam edemez. Kim olduklarını yazar mısın, ikinci hesabı bugün isteyeceğim.
Biri {who}, diğeri yan masadaki arkadaş. Hesap gelene kadar ortak parolayı kullanacaklar, engel olamadım.
Hesap açıldı. Ortak parola da hemen değişsin lütfen.
Değişti, artık ikisinin de kendi hesabı var.

Pazartesiden beri giriş yapamıyorum
{sys} sistemi pazartesiden beri parolamı kabul etmiyor. Bir yerden on dakikada bir eski parola gönderiliyor ve hesabım kilitleniyor.
Bu bir betik olmalı. Kendi parolanı bir işin içine yazmış mıydın?
Evet, geçen yıl {town} ofisindeki bir makineye. Hangisi olduğunu {who} biliyor.
Kilidi açtım, işi de durdurdum. Bu hafta ona ayrı bir anahtar vereceğim.
Şimdi girebiliyorum, teşekkürler. Bu sefer parolamı hiçbir yere yazmadım.

Yeni arkadaşın erişimi
{town} ofisinde yeni başlayan arkadaş salıdan beri {sys} erişimi bekliyor. Form onaylı ama kimse üstüne almamış.
Benim listemde form görünmüyor. Hangisini doldurdunuz?
Personel sayfasındakini. Pazartesi günü {who} imzaladı.
O eski form, artık bir yere gitmiyor. Hesabı formsuz açtım, doğrusunu sonra gönderirsin.
Arkadaş girebildi. Doğru form yolda.

Denetim için erişim listesi
Denetçiler {sys} üzerinde yazma yetkisi olan herkesin listesini istiyor. Klasördeki geçen yıldan kalma.
Öğleden sonra yenisini çıkarırım. Servis hesaplarını da istiyorlar mı?
Evet, hepsini. Eski listeye {who} ile baktık, {town} ofisinden on bir kişinin orada olmaması gerekiyor.
Dokuzu zaten silinmiş. Kalan ikisi için yöneticilerinin onayı lazım.
İkisinin de yazılı onayı bende. Onları da çıkarırsan listeyi gönderiyorum.
`),
  payments: list(`
Ödeme listesi beklemede
{town} ofisinin ödeme listesi yine beklemede. Tutarlar doğru, ama ikinci onayı veren kişi sonbaharda ayrıldı.
Onun yerine {who} onaylayabilir. {sys} üzerinde değişikliği istedim.
Sağ ol. Yetki geldi ama eski limitle, iki büyük ödeme hâlâ bekliyor.
Limiti bugünlük yükselttim. Yarın eski hâline döndüğüne bakar mısın?
İkisi de çıktı, limit de eski hâlinde.

Mutabakat bankayla tutmuyor
{town} ofisinin mutabakatı geçen ayki kadar açık veriyor. {sys} bir faturayı iki kez sayıyor.
Hangisi olduğunu biliyor musun? Geçen ay iki parça hâlinde gelen bir dosyaydı.
Buldum, {who} yardım etti. Zaman aşımından sonra dosya yeniden gönderilmiş, bunu denetleyen bir şey de yok.
O zaman farkı şimdilik elle işliyorum. Dosya adına bir denetim eklememiz gerek.
Denetim dünden beri devrede. Gelecek ay elle kayda gerek kalmaz.

Aynı faturaya iki ödeme
{town} ofisinin bir tedarikçisine aynı fatura için iki kez ödeme gitmiş. İlkini {sys} göndermiş, ikincisi elle girilmiş.
İkincisini kim girdi? O tedarikçiye elle ödeme yapılamaması gerekiyordu.
Sistemin çalışmadığı gün {who} girmiş. Parayı iade edecekler ama nedenini anlatan bir yazı istiyorlar.
Yazı imzalandı, gönderdim. Para gelince haber verir misin?
Bu sabah geldi, eksiksiz.

Banka son işlem saatini değiştirdi
Banka son işlem saatini öne almış. {sys} üçten sonra ne gönderirse ertesi güne kalıyor.
Ne zamandan beri? {town} ofisinin iki müşterisi parasını sordu bile.
Ayın birinden beri. Yazı, {who} izindeyken gelmiş.
İşin başlama saatini değiştirene kadar bankadan istisna istedim. Perşembeye kadar dönecekler.
Olmaz dediler. Artık iki buçukta değil birde başlatıyoruz.

Tedarikçinin yeni hesap numarası
{town} ofisinin bir tedarikçisi son faturaya yeni bir hesap numarası yazmış. Gerçek mi acaba?
Biri onları aramadan hiçbir şey değiştirmeyin. Faturadaki telefonu değil, {sys} kaydındaki telefonu arayın.
Aradık, {who} konuştu. Gerçekten banka değiştirmişler.
O zaman yazılı olarak da isteyelim, sonra iki kişi birlikte gireriz.
Yazı geldi. Yarın onda girelim mi?
`),
  wallet: list(`
Rezerv: aylık kontrol
Rezervin aylık kontrolü tutmuyor. {sys} bir transfer fazla gösteriyor, listeyi {who} hazırlamıştı.
Transferin tarihi ne? Yazın yeni cihazı denemek için küçük bir tutar göndermiştik.
Evet, o. Yine de listede olması gerekir.
Notuyla birlikte ekledim. Listeyi yeniden imzalatacağım, {who} öğleden sonra burada.
İmzalandı. Kontrol artık tutuyor.

İmza cihazı güncelleme istiyor
{town} ofisindeki imza cihazı güncelleme istiyor. O zamana kadar yalnızca diğer ikisiyle imzalayabiliriz.
Perşembe günkü ödeme çıkana kadar bekleyin lütfen. Sonra {who} yapabilir.
Ödeme çıktı, güncelleme de bitti. Şimdi cihazın {sys} üzerinde yeniden tanıtılması gerekiyor.
Tanıttım. Kasaya koymadan önce bir deneme imzası atar mısın?
Deneme geçti, cihaz kasada.

İkinci pay kimde?
{town} ofisi taşındığından beri ikinci pay kimde? {sys} kaydında hâlâ {who} yazıyor.
Taşınma haftasında teslim edilmişti. Kasada, mühürlü zarfta olmalı.
Gidip baktım. Zarf kasada, mühür de sağlam.
İyi, demek ki yalnızca kayıttaki ad yanlış. Düzelttireceğim.
Artık doğru. Baktığım günün tarihini de yanına yazdım.

Cüzdan limiti
Sıcak cüzdanın limiti kampanya için yükseltilmiş ve geri alınmamış. {sys} hâlâ yüksek limiti gösteriyor.
Kampanya çoktan bitti. Böyle kalmasını kim istedi?
İadeler yüzünden çeyrek sonuna kadar kalsın istiyorlar, {who} söyledi.
Bunu tarihiyle birlikte yazılı görmek isterim.
Yazısı klasörde. Limit ayın birinde düşüyor.

Pay değişimi
İkinci pay perşembe günü değişti, yani {sys} üzerindeki kopya eski. Lütfen kullanmayın, yalnızca kaydı kilitliyor.
Anlaşıldı. Yenisi doğrulandı mı?
Evet, {who} doğruladı. Eski kopyanın silinmesi kaldı.
Sildim. Ona bağlı başka bir şey kalmış mı, bakar mısın?
Kalmamış. Değişim tamam.
`),
  people: list(`
Gece zammı
Yeni gece zammı ayın birinde başladı ama {sys} eskisiyle hesaplıyor. {town} ofisinde on bir kişiyi etkiliyor.
Bunu siz mi giriyorsunuz, biz mi? Ben yalnızca yazıyı gördüm.
Girildi, {who} halletti. Fark gelecek maaşla yatacak.
On bir kişiye söyleyebilir miyiz? İkisi bana sordu bile.
Evet, söyleyin lütfen. Bordroda ayrı bir satırda görünecek.

İzin günleri tutmuyor
{sys} aktarımından beri {town} ofisinde üç kişinin izin günleri yanlış görünüyor.
Üç adı gönderir misin? Aktarımdan önceki liste hâlâ bende.
Ayrı bir mesajla gönderdim. Birinin eski kartı gerekiyor, {who} arıyor.
Üçü de düzeldi. Aktarım geçen yıldan devreden günleri atlamış.
Baktılar, şimdi doğru. Teşekkürler.

Sigorta için sözleşme kopyaları
Sigorta şirketi imzalı sözleşmeleri istiyor. {sys} üzerinde yalnızca taslakları bulabildim.
İmzalılar kâğıt olarak {town} ofisindeki dolapta. Kaç tane lazım?
Dört tane, hepsi geçen yıldan. Oradan biri tarayabilir mi?
Tarandı, {who} sigorta klasörüne koydu.
Sigortaya ulaştı, başka bir şey istemiyorlar.

Yanlış yazıcıya giden sözleşmeler
{town} ofisinin iki sözleşmesi yanlış yazıcıdan çıkmış. Ben aldım. Kim görmüş olabilir, bakabilir misin?
On dakika kadar orada kalmış. Odada yalnızca {who} varmış.
O zaman bunları imha edip yeniden basıyorum. {sys} hâlâ o yazıcıyı varsayılan gösteriyor.
Varsayılanı değiştirdim, artık her seferinde soruyor.
Böylesi daha iyi. İki sözleşme de imzalandı.

Prim listesi
{town} ofisinin prim listesinde iki ad iki kez geçiyor. {sys} sistemine girilmeden önce bakar mısın?
Gördüm. Birinde gerçekten aynı adı taşıyan iki kişi var.
Ya diğeri? Hata olduğunu düşünüyoruz, {who} aynı fikirde.
Evet, hata. İkinci satırı çıkardım, sicil numaralarını da ekledim.
Toplam da tutuyor şimdi. Bordroya iletiyorum.
`),
  systems: list(`
Sertifikanın süresi doluyor
{sys} sertifikasının süresi dokuz gün sonra doluyor. Hatırlatma da kimsenin okumadığı bir kutuya gidiyor.
Yenisini istedim. {town} ofisindeki sunucuya kim yükleyebilir?
Yükleyebilecek kişi {who}, ama çarşambadan önce olmaz.
Çarşamba yetişir. Dosya her zamanki yerde.
Yüklendi, {sys} yenisini gösteriyor. Hatırlatma artık bütün ekibe gidecek.

Disk doldu
{sys} sunucusunun diski yine doldu. Eski kayıtlar silindi, {who} iki hafta idare eder diyor.
Dolduran ne? Yazın yarısı boştu.
Her saniye yazılan tek bir mesaj. Yazılımı veren firma biliyor.
Onlardan tarih istedim. O zamana kadar kayıt düzeyini düşürüyorum.
İşe yaradı. O günden beri yüzde bir arttı.

Bu makine kimin?
{town} ofisinde cevap veren bir sunucu var ama ne işe yaradığını bilen yok. Belki {sys} ona bağlıdır.
Envanterde yok. Bir saat kapatıp kimin aradığına bakalım mı?
Öğlen denedik. {sys} gerçekten durdu.
O zaman bir sahibi ve yedeği olmalı. Birini bulana kadar ben üstleniyorum.
Teşekkürler. Envantere senin adınla ekledim, {who} durumu biliyor.

Yedek geride kalmış
{sys} yedeği dört gün geride. İş ise her şey yolunda diyor.
Tuhaf. İş ne zaman çalışıyor, neyi denetliyor?
Gece ikide. Yalnızca dosya var mı diye bakıyor, ne kadar eski olduğuna bakmıyor.
Tarihe de baksın lütfen. Ben elle tam yedek başlatıyorum.
Yedek tamam. İşi {who} düzeltti, artık böyle bir durumda uyarır.

Geri yükleme yanlış yere gitmiş
{sys} veritabanının geri yükleme denemesi yanlış yere gitmiş. {town} ofisinde iş ortaklarının erişebildiği bir makineye yüklenmiş.
O makineyi hemen ağdan çıkarın. İçinde gerçek veri var mıydı?
Çıkardık. Veri bir gece öncesine ait, yani evet. Kayıtları {who} inceliyor.
Birinin okuyup okumadığını akşama kadar bilmem gerek. Okunduysa bildirmek zorundayız.
Okuyan olmamış, kayıtlarda yalnızca kendi adreslerimiz var. Dökümü {who} gönderecek.
`),
  ordinary: list(`
Perşembe günü için oda
{town} ofisindeki büyük oda perşembe günü dolu. Küçüğünü mü alalım, cumaya mı bırakalım?
Bana cuma daha uygun. Kaç kişiyiz?
Yedi. Cuma bir tek {who} için uygun değil.
O zaman perşembe kalsın, küçük odayı alalım.
Küçük oda ondan on ikiye kadar bizim.

Otopark kapalı
{town} ofisinin otoparkı çalışma yüzünden iki hafta kapalı. Kalan yerlerin listesi bizde, {who} dağıtıyor.
Misafir için yer var mı? Salı günü iki kişi bekliyorum.
Yalnızca binanın arkasındaki sokakta. İstersen bizimkilerden birini ayırayım.
Bir tane yeter, birlikte geliyorlar. Teşekkürler.
14 numara sizin. Bu arada çalışma bir hafta uzamış.

Öğle yemeği
Çarşamba günü {town} ofisinden gelen arkadaşlarla yemeğe çıkıyoruz. Gelir misin?
Memnuniyetle. Nereye, saat kaçta?
Sahildeki lokantaya, yarımda. Masayı {who} ayırtıyor.
On dakika gecikebilirim, bana mercimek çorbası söyleyin.
Güzel oldu. Bunu her ay yapalım diyoruz.

Bayram izinleri
Bayram haftasının izin planı açıldı. {town} ofisinde her gün en az iki kişi kalmalı.
Ben bayramdan önceki iki günü istiyorum.
Aynı günleri {who} senden önce yazmış. Aranızda anlaşabilir misiniz?
Anlaştık, ben bayramdan sonraki iki günü alıyorum.
Plan tamam öyleyse. Her zamanki klasörde.

Çay makinesi
{town} ofisinin ikinci katındaki çay makinesi yine bozuldu. Tamirci yarın geliyor.
Yine mi? Yazdan beri bu üçüncü.
Bu sefer yanında götürdü. O zamana kadar çayı {who} demliyor.
Bardak da kalmamış. Nereden alıyoruz?
Merdivenin yanındaki dolaptan. Yeni makine de sipariş edildi.
`),
};

// A sentence that fits every affair, as in letters.js.
const more = (pick, ...key) => {
  const p = (l, k) => pick(l, ...key, k);
  return p([
    () => `${p(['Dün', 'Bu sabah', 'Geçen hafta', 'Az önce'], 1)} bunu {who} ile konuştum.`, () => `Kaydı OPS-{ticket}${p(['', ', lazım olursa', '. Cevabını oraya da yazarsan sevinirim', '. {who} takip ediyor'], 1)}.`,
    () => `${p(['Salı', 'Çarşamba', 'Perşembe'], 2)} gününden itibaren ${p(['yokum', 'eğitimdeyim', '{town} ofisindeyim', 'geç vardiyadayım'], 1)}, ${p(['yazarsan görürüm', 'öncesinde ararsan iyi olur', 'o sırada {who} yardımcı olur'], 3)}.`, () => `${p(['Anlaşılmayan bir şey olursa', 'Daha kolaysa', 'Fazlası gerekirse'], 1)} ${p(['ara beni', 'yanına uğrarım', 'öğlen konuşuruz', '{who} anlatabilir'], 2)}.`,
    () => p(['Geç cevap verdiğim için kusura bakma.', 'Kısa yazıyorum, iki toplantı arasındayım.', '{who} kopyada, bilgisi olsun.', 'Umarım haftan iyi geçiyordur.', '{who} selam söylüyor.'], 1),
  ], 0)();
};

export const TURKISH = {
  locale: 'tr', land: 'TR', AFFAIRS, more, reply: 'Ynt: ', word: 'fatura',
  hi: ['Merhaba,', 'Merhaba {first},', 'Günaydın,', '{first} merhaba,', 'Selam,', 'Selam {first},', 'İyi günler,'], bye: ['Selamlar,', 'Teşekkürler,', 'İyi çalışmalar,', 'Kolay gelsin,', 'Saygılarımla,', 'Görüşmek üzere,'],
  lead: ['Kendin de bakabilirsin: {url} , anahtar {token} .', 'Bunun için {url} adresinde {token} kullanıyorum, yalnızca okuma yetkisi var.', 'Veriler şurada: {host} . Seninki çalışana kadar bunu kullan: {token} .', 'Kontrol için: {url} , erişim {token} . Lütfen kimseyle paylaşma.', 'Hepsi {url} adresinde. Bendeki erişim {token} , bakmak için yeterli.'],
  nolead: ['Devamı {back} tarihli mesajımda.', 'Ayrıntıları {back} günü yazmıştım.', 'Değişiklikten önce, {back} günü yazdığım mesaja da bak.', '', '', '', ''],
  towns: ['İstanbul', 'İzmir', 'Mersin', 'Samsun', 'Trabzon', 'Bursa', 'Kocaeli', 'Tekirdağ', 'Antalya', 'Çanakkale', 'Bandırma', 'İskenderun'],
  // Names that together make somebody well known are left out, such as Şimşek and Koç.
  first: words(`Ayşe Fatma Emine Hatice Zeynep Elif Merve Esra Büşra Özge Seda Gül Derya Pınar Selin Ebru Burcu Gamze Tuğba Aslı Ceren Deniz Ece Gizem İrem Melis Nazlı Sevgi Şule Yasemin
    Mehmet Mustafa Ali Hüseyin Hasan İbrahim Murat Emre Can Kerem Onur Tolga Volkan Barış Çağlar Erdem Fatih Halil Kaan Levent Okan Selçuk Yiğit Kemal Orhan Nihat`),
  last: words(`Yılmaz Kaya Demir Yıldız Arslan Çetin Kara Kurt Özkan Korkmaz Acar Güler Tekin Keskin Avcı Işık Uçar Bozkurt Yavuz Duman Aktaş Taş Köse Güven Ünal Tunç Toprak Bayram Ergin Dinç Ekinci Balcı Özer Altun Coşkun`),
};
