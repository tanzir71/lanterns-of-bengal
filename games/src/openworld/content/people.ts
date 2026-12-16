export const outfits = [
  'ped-player','ped-man-lungi','ped-man-panjabi','ped-woman-sari','ped-woman-kameez',
  'ped-schoolchild','ped-elder','ped-boatman','ped-vendor',
] as const
export type Look=typeof outfits[number]
// In the same order as the named households in slice.region.json.
export const household:Look[]=[
  'ped-elder','ped-boatman','ped-schoolchild','ped-man-panjabi','ped-woman-sari',
  'ped-man-lungi','ped-vendor','ped-man-panjabi','ped-woman-kameez','ped-man-lungi',
]
export const stride={walk:1.12,run:1.5,step:.37,stance:.116,sway:.027}
export const footwork={start:2.1,stop:2.25,grip:.76,minStride:.48}
export const cloth=[
  ['#f1d095','#b62428','#ffe196'], ['#e2e0bf','#24737b','#f7cb73'], ['#3b6791','#183855','#f9da8b'],
  ['#bb3728','#eb9c3e','#ffe6a3'], ['#285f70','#ed7847','#ffdb90'], ['#f7e7c6','#22416c','#bb3929'],
  ['#e2d7bb','#758c81','#fcf0c9'], ['#457c7e','#ad4028','#f3b765'], ['#824337','#c68538','#f3d281'],
] as const
