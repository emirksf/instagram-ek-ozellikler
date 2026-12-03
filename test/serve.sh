#!/bin/bash
# Test sayfasını http://127.0.0.1:8766 adresinde sunar (gerçek Instagram'a hiçbir istek gitmez). Örnek adresler:
#   /index.html?fresh=1            — temiz başlangıç (tanıtım ekranı)
#   /index.html?nf=30000           — 30 bin takipçili hesap
#   /index.html?trunc=1            — Instagram takipçi listesini erken bitirir
#   /index.html?fail=1             — Instagram takip işlemlerini reddeder (feedback_required)
#   /index.html?login=0            — oturum kapalı
#   /index.html?nogql=1            — Instagram'ın GraphQL takip sorgusu yok (eski REST ucuna düşülür)
#   /index.html?nogql=1&ghost=1    — eski REST ucu "ok" der ama takibi bırakmaz (Kasım 2026 hatası)
#   /index.html?noshow=1&nocount=1&trunc=1 — geri takip bilgisi ve takipçi sayısı yok, liste eksik (Aralık 2026 hatası)
#   /index.html?newfans=1          — takipçi listesi tarandıktan sonra 10 kişi daha geri takip etmiş (bayat liste)
#   /index.html?noprofile=1        — Instagram'ın profil sorgusu da yok
#   /index.html?speed=0.01         — bekleme süreleri 100 kat kısa (varsayılan)
cd "$(dirname "$0")/.." && node scripts/bundle.mjs --test && cd test/out && exec python3 -I -m http.server 8766 --bind 127.0.0.1
