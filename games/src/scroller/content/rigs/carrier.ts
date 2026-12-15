// Joint and contour coordinates use the same side elevation as the approved
// carrier. The renderer maps the complete trimmed master into this space once.
export const master={left:154,top:86,width:149,height:603,sole:689,centre:220}
export const bones={
  face:{x:243,y:178,r:108,mask:'M190 80H305V181L262 182L256 205L218 190L227 172L193 156Z'},
  body:{x:234,y:344,r:178,mask:'M224 183L253 183L285 226L290 349L219 343L197 301L202 222Z'},
  scarf:{x:222,y:197,r:179,mask:'M225 182Q246 183 251 214Q224 193 208 216L199 271L191 369L149 363L149 203Z'},
  sleeve:{x:224,y:226,r:105,mask:'M204 217Q212 199 233 203Q249 207 247 239L234 267L222 315L197 312L201 257Z'},
  hand:{x:211,y:307,r:139,mask:'M197 300L223 299L234 399L244 414L241 435L218 440L210 435L210 391Z'},
  wrap:{x:235,y:359,r:178,mask:'M229 335L290 344L306 454L286 507L253 525L252 444L244 408L231 397Z'},
  calf:{x:221,y:515,r:151,mask:'M202 553L242 552L236 657L203 661L196 579Z'},
  sandal:{x:221,y:660,r:84,mask:'M206 641L234 641L244 652L300 667V692H193L199 654Z'},
  light:{x:227,y:432,r:125,mask:'M199 431L210 428L213 441L241 439L241 428L255 437L258 554L195 554Z'},
} as const
export type Bone=keyof typeof bones
export const cycle={
  stride:16, lift:38, reach:89, thigh:156, shin:145,
  scarfDrag:.13, headTilt:.045, stepBob:7, armAngle:.43, lanternLag:.2, landing:.004,
  swingTicks:31, arc:1.45,
}
