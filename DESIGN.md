# Dokumentacja Projektowa: Cosmic Survivor

Ten dokument opisuje szczegółowo mechaniki gry, rodzaje przeciwników oraz system rozwoju postaci, aby ułatwić zrozumienie balansu i logiki "pod maską".

## 🏎️ Rdzeń Rozgrywki (Game Loop)
Gra działa w cyklu `requestAnimationFrame` z dynamicznym obliczaniem czasu klatki (`dt`), co zapewnia płynność na różnych monitorach.
- **Kamera**: System śledzi gracza (`Smooth Camera`), pozostawiając go w centrum i przesuwając tło (parallax starfield).
- **Świat**: Gra odbywa się w nieskończonej przestrzeni (brak twardych granic), a obiekty są usuwane lub spawnują się relatywnie do pozycji gracza.

## 👾 Przeciwnicy (Enemies)
Przeciwnicy spawnują się poza krawędzią ekranu i zawsze dążą bezpośrednio w stronę gracza.

| Typ | Emoji | Szybkość | HP | Zachowanie |
| :--- | :---: | :--- | :--- | :--- |
| **Normalny** | 👽 | 100 px/s | 50 | Standardowy przeciwnik, średnia prędkość. |
| **Szybki** | 👾 | 160 px/s | 30 | Mało zdrowia, ale trudno mu uciec. |
| **Tank** | 🛸 | 60 px/s | 150 | Duży, wolny, wytrzymuje wiele strzałów. |

**Skalowanie trudności**:
- Początkowo przeciwnicy spawnują się co 1.5 sekundy.
- Co każdą minutę czas ten skraca się, aż do minimum 0.2 sekundy (fala co 5 klatek przy 60 FPS).

## 🆙 System Ulepszeń (Upgrades)
Po zdobyciu odpowiedniej liczby ⭐ (XP), gra przechodzi w stan `LEVEL_UP`. Gracz wybiera jedną z trzech losowych kart:

1.  **Laser Power**: Zwiększa obrażenia zadawane przez każdy pocisk o 10.
2.  **Thrusters**: Zwiększa prędkość poruszania się statku o 15%.
3.  **Rapid Fire**: Zmniejsza opóźnienie między strzałami o 10% (stackuje się multiplikatywnie).
4.  **Hull Reinforcement**: Zwiększa maksymalne HP o 20 punktów i natychmiastowo leczy uszkodzenia.
5.  **Long Range**: Zwiększa czas życia pocisków o 1 sekundę (pozwala razić cele dalej).

## ⚔️ System Walki
- **Auto-Aim**: System co klatkę wyszukuje najbliższego przeciwnika w zasięgu 600 jednostek.
- **Pociski**: Są wystrzeliwane jako niezależne byty o określonym czasie życia. Jeśli pocisk nie trafi w cel przed wygaśnięciem, znika.
- **Kolizje**: Oparte na dystansie euklidesowym między środkami emoji. Promień kolizji zależy od wielkości emoji (size/2).

## 🎁 System Łupów (Pickups)
Po pokonaniu przeciwnika istnieje szansa na drop:
- **90% szans na drop**:
  - **90% szans**: ⭐ Star (XP) - dodaje punkty doświadczenia.
  - **10% szans**: 🔋 Battery (Health) - leczy 25 HP.
- **Magnetyzm**: Gdy gracz zbliży się do ⭐ na odległość mniejszą niż 150 px, gwiazda zaczyna być przyciągana w jego stronę z dużą prędkością.

## 🎨 Polerowanie (Juice)
- **Screen Shake**: Ekran drży przy otrzymaniu obrażeń lub zniszczeniu silniejszego wroga.
- **Floating Text**: Białe liczby obrażeń pojawiają się nad wrogami, informując o sile ataku.
- **Feedback dźwiękowy**: Różne tony syntezatora dla strzału (opadający), trafienia (niski/szorstki) i awansu (wznoszący).
