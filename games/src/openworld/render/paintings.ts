import { paintings, type Sheet } from '../../engine/render/paintings'

export function villageArt() {
  const maps=import.meta.glob<Sheet>('../assets/atlas-*.json',{eager:true,import:'default'})
  const pages=import.meta.glob<string>('../assets/atlas-*.webp',{eager:true,import:'default',query:'?url'})
  return paintings(Object.values(maps),pages)
}
