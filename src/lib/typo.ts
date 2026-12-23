// Typographie française : « ? », « ! », « : » ou un guillemet jamais seuls en début ou en fin de ligne
export const fr = (text: string) => text.replace(/ ([?!:;»…])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
