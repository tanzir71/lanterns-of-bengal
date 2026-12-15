export const stations=['autoRadio','mus-nw-title','mus-nw-ch1'] as const
export const handlingSounds={
  foot:      {bell:1,   board:'step',  rate:1,   stride:.78, sound:'step',   gain:.45},
  bicycle:   {bell:1.3, board:'handle',rate:1.25,stride:4.2, sound:'handle', gain:.13},
  rickshaw:  {bell:1,   board:'board', rate:1.1, stride:4.7, sound:'handle', gain:.18},
  nouka:     {bell:.8,  board:'land',  rate:.83, stride:2.6, sound:'board',  gain:.2},
  bus:       {bell:.63, board:'open',  rate:.62, stride:18,  sound:'bump',   gain:.12},
  cng:       {bell:1.08,board:'open',  rate:.92, stride:12,  sound:'handle', gain:.13},
  easybike:  {bell:1.19,board:'handle',rate:.94, stride:9,   sound:'board',  gain:.08},
  engineboat:{bell:.75, board:'land',  rate:.75, stride:9,   sound:'board',  gain:.16},
  launch:    {bell:.58, board:'land',  rate:.56, stride:15,  sound:'board',  gain:.17},
  motorbike: {bell:1.38,board:'open',  rate:1.34,stride:11,  sound:'handle', gain:.12},
} as const
