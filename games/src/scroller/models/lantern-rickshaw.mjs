// Dimensions in metres. The hood is a folded cloth shell supported by two curved ribs.
export default function build(T) {
  const root=new T.Group()
  const rubber=0x2a2624, iron=0x3a2a20, brass=0xf6c36b, blue=0x2f7f7a
  const red=0xb8432f, wine=0x8e3b2c, sand=0xe8dfcc, wood=0x7a5a3c
  const materials=new Map()
  function mesh(geometry,colour,x,y,z,name='frame') {
    if(!materials.has(colour)) materials.set(colour,new T.MeshBasicMaterial({color:colour,side:T.DoubleSide}))
    const m=new T.Mesh(geometry,materials.get(colour))
    m.position.set(x,y,z)
    m.name=name
    root.add(m)
    return m
  }
  function box(x,y,z,length,height,width,colour,name) {
    return mesh(new T.BoxGeometry(length,height,width),colour,x,y,z,name)
  }
  function tube(a,b,r,colour,name) {
    const first=new T.Vector3(...a), second=new T.Vector3(...b)
    const d=second.clone().sub(first)
    const mid=first.lerp(second,.5)
    const m=mesh(new T.CylinderGeometry(r,r,d.length(),6),colour,mid.x,mid.y,mid.z,name)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
  }
  function wheel(x,z,name) {
    mesh(new T.TorusGeometry(.317,.027,7,36),rubber,x,.344,z,name)
    mesh(new T.TorusGeometry(.291,.009,4,32),0x8a9196,x,.344,z)
    for(let i=0;i<6;i++) {
      const dx=.3*Math.cos(i*Math.PI/6),dy=.3*Math.sin(i*Math.PI/6)
      tube([x-dx,.344-dy,z],[x+dx,.344+dy,z],.009,0x8a9196)
    }
    tube([x,.344,z-.033],[x,.344,z+.033],.066,brass)
  }
  wheel(.856,0,'front')
  for(const s of [-1,1]) wheel(-.817,.515*s,s<0?'rear-left':'rear-right')
  tube([-.817,.344,-.529],[-.817,.344,.529],.032,iron)
  tube([-.817,.344,0],[.213,.304,0],.041,iron)
  tube([.214,.304,0],[.765,.875,0],.037,blue)
  tube([.17,.311,0],[.12,.898,0],.031,blue)
  tube([.14,.705,0],[.759,.854,0],.032,iron)
  tube([.856,.344,0],[.717,1.085,0],.027,iron)
  tube([.717,1.085,-.33],[.717,1.085,.33],.02,brass)
  // Front carrier, bell and a clay-red rain guard over the steering wheel.
  box(.863,.899,0,.322,.048,.388,blue)
  for(const side of [-1,1]) {
    box(.88,.944,.183*side,.292,.065,.018,brass)
    tube([.861,.342,0],[.967,.884,side*.15],.013,iron)
  }
  mesh(new T.CylinderGeometry(.057,.06,.045,12),brass,.71,1.113,.23)
  for(let j=-3;j<=3;j++) {
    const a=j*.29
    box(.856+.411*Math.sin(a),.344+.411*Math.cos(a),0,.126,.032,.119,red).rotation.z=-a
  }
  box(.835,.534,0,.092,.426,.119,brass)
  for(const s of [-1,1]) {
    tube([.718,1.085,s*.33],[.567,1.093,s*.33],.029,rubber)
    tube([-.817,.344,s*.362],[-.94,.781,s*.36],.04,blue)
    tube([-.817,.344,s*.362],[-.5,.781,s*.36],.04,blue)
    tube([-.14,.49,s*.386],[-.395,.854,s*.386],.028,brass)
    tube([-.91,.817,s*.404],[-.29,1.672,s*.422],.018,brass)
    tube([-.97,.817,s*.404],[-1.102,1.588,s*.417],.035,wood)
    tube([-.467,.84,s*.404],[-.42,1.067,s*.404],.022,iron)
    box(-.724,1.068,.404*s,.62,.05,.06,wood)
    box(-.339,.552,s*.313,.41,.038,.038,blue).rotation.z=-.51
  }
  box(.106,.899,0,.295,.078,.235,rubber)
  box(.093,.938,0,.256,.024,.221,wood)
  box(-.14,.467,0,.306,.054,.811,wood)
  box(-.725,.737,0,.78,.294,.953,blue,'seat')
  box(-.806,.71,0,.762,.068,1.09,red)
  for(const side of [-1,1]) box(-.732,.762,.467*side,.907,.054,.115,brass)
  box(-.72,.762,0,.742,.044,1.065,brass)
  box(-.294,.537,0,.318,.153,.792,blue)
  box(-.706,.902,0,.678,.065,.867,red)
  box(-1.028,1.11,0,.108,.562,.844,wine).rotation.z=.123
  box(-1.094,1.069,0,.046,.425,.826,blue)
  box(-1.116,1.062,0,.022,.242,.502,brass)
  box(-1.131,1.062,0,.014,.184,.438,red)
  // A fan of hoops holds up the canopy. Gold welts delineate the seams.
  const ribs=10
  const hoop=i=>[-.684-.471*Math.cos(i*Math.PI/ribs),1.368+.408*Math.sin(i*Math.PI/ribs)]
  const fan=new T.Shape()
  fan.moveTo(-.91,.936)
  for(let i=0;i<=ribs;i++) fan.lineTo(...hoop(i))
  fan.closePath()
  for(const s of [-1,1]) {
    mesh(new T.ShapeGeometry(fan),red,0,0,s*.426)
    for(const i of [1,3,5,7,9]) {
      const [bx,by]=hoop(i)
      tube([-.91,.94,s*.429],[bx,by,s*.429],.012,wine)
      const px=(bx*3-.91)/4,py=(by*3+.94)/4
      box(px,py,s*.434,.074,.074,.023,brass).rotation.z=Math.PI/4
    }
  }
  for(let i=0;i<ribs;i++) {
    const [x,y]=hoop(i),[bx,by]=hoop(i+1)
    const length=Math.hypot(bx-x,by-y)+.027
    const turn=Math.atan2(by-y,bx-x)
    const cloth=box((x+bx)/2,(y+by)/2,0,length,.032,.893,i%2?red:wine,'canopy')
    cloth.rotation.z=turn
    for(const side of [-1,1])
      box((x+bx)/2,(y+by)/2,.443*side,length,.045,.035,brass).rotation.z=turn
    if(i%2===0) tube([x,y,-.451],[x,y,.451],.021,blue)
  }
  for(const z of [-.34,-.17,0,.17,.34]) {
    box(-.68,1.792,z,.126,.015,.126,brass).rotation.y=Math.PI/4
    box(-.68,1.803,z,.063,.008,.063,blue).rotation.y=Math.PI/4
    box(-.219,1.332,z,.044,.086,.096,sand)
  }
  return root
}
