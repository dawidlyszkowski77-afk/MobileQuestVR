# Mobile Quest VR — wersja przeglądarkowa

## Uruchomienie
Projekt korzysta z Three.js ładowanego z CDN, więc przy uruchomieniu potrzebny jest internet.

Czujniki ruchu i kamera wymagają bezpiecznego kontekstu HTTPS (albo localhost). Najprościej:
1. Wgraj folder na hosting obsługujący statyczne strony, np. GitHub Pages lub Netlify.
2. Otwórz adres HTTPS na telefonie w Chrome.
3. Wybierz „Włącz śledzenie głowy” i zezwól na dostęp do czujników.
4. Włóż telefon do gogli Cardboard i wybierz „Tryb VR”.

## Sterowanie
- Włącz śledzenie głowy — prosi o dostęp do orientacji urządzenia.
- Tryb VR — przełącza obraz na dwa widoki obok siebie.
- Wycentruj — ustawia aktualny kierunek jako przód.
- Ustawienia — IPD (50–75 mm) i FOV (60–110°).
- Dotknięcie obrazu w trybie VR — ponowne centrowanie.

## Ważne ograniczenia
To jest pierwszy port przeglądarkowy: odtwarza pokój, panele, ustawienia, stereo i orientację telefonu. Nie jest to pełna emulacja Meta Quest 3S ani pełna korekcja optyczna gogli. Zachowanie czujników zależy od telefonu i przeglądarki. Wirtualne dłonie / MediaPipe i sterowanie gestami są kolejnym etapem. Kamera tylna musi widzieć dłonie; przednia kamera zwykle widzi twarz, a nie ręce.
