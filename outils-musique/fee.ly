\version "2.24.0"
\language "english"
accords = \chordmode {
  s1*2
  e2:m a2:m6/e e2:dim7 ds2:dim7/e
  e2.:m a4:m6/e ds4:dim/e e4:dim d2:dim7/e
  e2:dim7 ds2:dim7/e e4:m a4:m e2:m
  c2:7 a2:dim7 ds4:dim7/e e4:m fs2:7.9-
  b2:m/fs fs2:7 b4 fs4:7.5- b2
  e2.:m a4:m6/e ds4:dim7/e e4:dim7 d2:dim7/e
  e2:dim7 ds2:dim7/e e4:m a4:m e2:m
  fs2.:7 b4:7 e2.:7 a4:7
  d2.:7 g4 b2:7 e2:m
}
melodie = \relative f' {
  \time 2/2 \key e \minor
  r4 e4 r4 fs4 | r4 g4 r4 ds4 |
  r4 fs'8 e8 g4 fs4 | ds4 e4 d8 d8 d4 |
  cs8 cs8 cs4 c8 c8 c4 | b8 e8 c8 e8 b4 e,16 d16 c16 b16 |
  bf4 g''8 e8 g4 fs4 | c'4 b4 g8 g8 g4 |
  fs8 fs8 fs4 e8 e8 e4 | ds8 fs8 e8 fs8 ds4 b,16 a16 g16 fs16 |
  e4 g''8 e8 g4 fs4 | ds4 e4 d8 d8 d4 |
  cs8 cs8 cs4 c8 c8 c4 | b8 e8 c8 e8 b4 g16 fs16 e16 d16 |
  cs4 e'8 cs8 e4 ds4 | b,4 d'8 b8 d4 cs4 |
  a,4 c'8 a8 c4 b4 | b,4 b'16 ds16 fs16 b16 e,4 e,4 |
}
\score { << \new Staff = "melodie" \melodie \new Staff = "accords" \accords >> \midi { } }
