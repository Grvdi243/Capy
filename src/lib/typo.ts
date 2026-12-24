// Typographie française : « ? », « ! », « : » ou un guillemet jamais seuls en début ou en fin de ligne ;
// une terminaison (« -ir ») jamais coupée après son tiret (\u2060 : un joint invisible)
export const fr = (text: string) => text.replace(/ ([?!:;»…])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(^|\s)-(?=\p{L})/gu, '$1-\u2060')
