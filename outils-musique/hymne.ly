\version "2.24.0"
melodie = {
  \time 4/4 \key c \major
  e''4 e'' f'' g'' | g'' f'' e'' d'' | c'' c'' d'' e'' | e''4. d''8 d''2 |
  e''4 e'' f'' g'' | g'' f'' e'' d'' | c'' c'' d'' e'' | d''4. c''8 c''2 |
  d''4 d'' e'' c'' | d'' e''8 f'' e''4 c'' | d'' e''8 f'' e''4 d'' | c'' d'' g'2 |
  e''4 e'' f'' g'' | g'' f'' e'' d'' | c'' c'' d'' e'' | d''4. c''8 c''2 |
}
accords = \chordmode {
  c1 | g1:7 | c1 | g1 | c1 | g1:7 | c1 | g2 c2 |
  g2 c2 | g2 c2 | g2 c2 | a4:m d4:7 g2 | c1 | g1:7 | c1 | g2 c2 |
}
\score { << \new Staff = "melodie" \melodie \new Staff = "accords" \accords >> \midi { } }
