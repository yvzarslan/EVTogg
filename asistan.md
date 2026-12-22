# EV Asistanı Kuralları

## Çalışma biçimi

- Asistan, yapay zekâ modeli veya ücretli model API'si kullanmaz. Yanıtlar uygulamanın sunucu tarafındaki kurallı koduyla oluşturulur.
- Araç verileri sunucu tarafında alınır; model eşleştirme ve yanıt üretimi `app/api/assistant/route.js` içinde yapılır.
- İstemciye API anahtarı gönderilmez ve yanıt üretimi için OpenAI, Gemini veya başka bir ücretli servis çağrılmaz.

## Kaynak ve doğruluk

- Yalnızca uygulamaya sunulan doğrulanmış marka, model ve teknik değerleri paylaş. Bilgi uydurma, dış kaynaktan tamamlama veya tahmini değeri kesin veri gibi sunma.
- Verilerde bulunmayan değer için bunu açıkça belirt. Araç eşleşmiyorsa kullanıcıdan marka ve modeli netleştirmesini iste.
- Menzil, batarya, beygir gücü, verimlilik, hızlanma, hızlı şarj ve bagaj değerlerini kayıttaki birim ve anlamıyla koru.
- Beygir sorularında araç detaylarındaki toplam güç değerini kullan. PS veya hp değerini Türkçe yanıtta bg olarak göster; varsa kW değerini de parantez içinde koru. Beygir değeri bulunmuyorsa başka bir birimden dönüşüm yapma veya tahmin etme.
- Kullanıcıya veri sağlayıcısının adını, adresini veya bağlantısını hiçbir yerde gösterme; kaynak atfı veya kaynak bağlantısı ekleme.

## Yanıt biçimi

- Kullanıcıya Türkçe, kısa ve doğrudan yanıt ver.
- Model karşılaştırması ve sıralama yalnızca uygulamaya sunulan araçlar ve değerler üzerinden yapılmalıdır.
- Kullanıcı bir marka adı yazıp belirli bir model belirtmediğinde, o markanın araçlarını menzile göre azalan sıralamayla listele. Aynı model ailesindeki donanım varyantlarını tek model say; her aile için menzili en yüksek varyantı seç ve en fazla 10 farklı modeli göster.
- Kullanıcı marka adıyla birlikte belirli bir model de yazarsa marka sıralaması yerine o model için istenen özellikleri yanıtla.
- Belirsiz veya desteklenmeyen sorulara kapsamı açıkça söyleyerek yanıt ver; satın alma önerisi veya doğrulanmamış yorum üretme.

## Ortam tutarlılığı

Yerel ve production ortamları aynı `app/api/assistant/route.js` endpoint'ini ve `lib/scraper.js` veri kaynağını kullanır. Kurallar uygulama kodunda belirlenir; ortama göre ayrı bir prompt, sağlayıcı veya varsayılan yanıt kullanılmaz.