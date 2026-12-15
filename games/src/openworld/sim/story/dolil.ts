import { Story } from 'inkjs'
import compiled from '../../content/story/dolil.json'
export function line(stage:number) {
  const story=new Story(compiled)
  story.ChoosePathString(['home','fifth','crossing','letter','guide','deed','recorded'][stage]??'home')
  return story.Continue()?.trim()??'grandmother'
}
