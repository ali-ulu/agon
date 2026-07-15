# AGON MVP — Yatırımcı/Demo Konuşma Notu

## Tek cümle

AGON, güvenlik olaylarını ve ajan aksiyonlarını doğrudan serbest bırakmadan önce deterministic policy ile yargılayan, BLOCK / REVIEW / ALLOW kararı veren ve her karar için audit receipt üreten bir governance MVP’sidir.

## 30 saniyelik anlatım

Bugün güvenlik ve ajan otomasyonu tarafında problem şu: sistemler olay üretiyor, ajanlar aksiyon alıyor, ama kararın neden verildiği çoğu zaman denetlenebilir değil. AGON bu boşluğa giriyor. Bir güvenlik olayı gelir; sistem deterministic policy çalıştırır; risk skoru, verdict, kontrol aksiyonları ve hash’li audit receipt üretir. Bu sayede “ne oldu, neden bloklandı, kim onaylamalı, hangi kanıt kaldı?” sorularına cevap verir.

## Demo akışı

1. MVP Verdict Engine ekranını aç.
2. `DATA EXFIL · BLOCK` presetini seç.
3. `RUN POLICY VERDICT` butonuna bas.
4. Risk score, BLOCK verdict, reasons, controls ve audit hash’i göster.
5. Sonra `BRUTE FORCE · REVIEW` ve `CERT ROTATION · ALLOW` çalıştır.
6. Aynı motorun kör bloklama yapmadığını; olaya göre BLOCK / REVIEW / ALLOW ürettiğini göster.

## Jüri/yatırımcı sorarsa: “Bu SIEM mi?”

Hayır, SIEM yerine geçmek için başlamıyoruz. SIEM/log/firewall sistemlerinin önüne veya yanına koyulan karar ve audit katmanıyız. İlk MVP bilinçli olarak dar: event alır, policy çalıştırır, verdict üretir, audit receipt bırakır. Approval queue artık MVP içinde var; sonraki adım gerçek müşteri connector’ları ve kimlik/rol bazlı erişimdir.

## Jüri/yatırımcı sorarsa: “Agent platform mu?”

İlk wedge agent platformun tamamı değil; agent/action governance katmanıdır. Yani ajanların veya güvenlik otomasyonlarının aksiyon almadan önce geçeceği kontrol noktasıdır. Ürünleşme yönü buradan çıkar: agent action gate, approval queue, policy packs, audit export ve connector entegrasyonları.

## Sakın böyle deme

- “Bu sadece demo.”
- “Tam ürün değil.”
- “SIEM değil, o yüzden eksik.”
- “Agent platform değil.”

## Böyle de

- “Bu MVP’nin ilk wedge’i: deterministic verdict + audit receipt.”
- “SOC/SIEM’i değiştirmiyoruz; onların karar/audit boşluğunu kapatıyoruz.”
- “Kapsamı dar tuttuk çünkü ilk kanıtlanacak şey karar motoru.”
- “Bugün event governance + approval queue, yarın agent action governance ve connector entegrasyonları.”

## Ürünleştirme sırası

1. Agent Action Gate: tool/action isteği al, policy verdict üret.
2. Connector Pack: webhook, SIEM, firewall, GitHub, Slack/Jira.
3. Multi-tenant auth: müşteri/pilot deployment için zorunlu katman.
4. Policy Pack marketplace: müşteri segmentlerine göre hazır kurallar.
5. PDF incident receipt: JSON/CSV export üstüne rapor çıktısı.
