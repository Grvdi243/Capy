// Écrit par donnees-lecon.mjs : ne pas modifier à la main
export const REGLE = "Estar sert pour un état qui peut changer (fatigué, content, malade) et pour dire où l'on est. Estoy, estás, está, estamos, estáis, están. Le « je » (yo) est souvent omis : la terminaison suffit."
export const VOIX = {"Estoy bien":"l-p6b1054fb","Estoy en casa":"l-p566a3eb2","Estoy cansado":"l-p0da3096c","¿Cómo estás?":"l-p7f60a441","¿Dónde estás?":"l-pc69171d5","Estamos juntos":"l-p019046f4","La comida está rica":"l-p5785b251","Está aquí":"l-p2bacbf22","Estoy contento":"l-pd8387873","Estoy un poco enfermo":"l-p9012908d","Estamos en casa":null}
export const MOTS = {"juntos":"l-w3318cfec","casa":"l-w9f253efd","poco":"l-w92bf6602","Estamos":"l-w280ad96f","aquí":"l-wc6381f61","contento":"l-w894e0957","estás":"l-wba26f453","Estoy":"l-wc168af73","Cómo":"l-w7b992bcf","enfermo":"l-wbbd152af","un":"l-w61433a5a","Está":"l-w200ffa32","bien":"l-wbf3d8c47","Dónde":"l-w794402fd"}
export const ETAPES = [
  {"kind":"new","item":{"t":"Estoy bien","tr":"Je vais bien"}},
  {"kind":"new","item":{"t":"Estoy en casa","tr":"Je suis à la maison"}},
  {"kind":"qcm","reverse":false,"prompt":"Estoy cansado","answer":"Je suis fatigué","choices":["Je suis fatigué","Il / elle est ici","Je suis content","Je suis à la maison"],"item":{"t":"Estoy cansado","tr":"Je suis fatigué"}},
  {"kind":"qcm","reverse":true,"prompt":"Comment vas-tu ?","answer":"¿Cómo estás?","choices":["¿Cómo estás?","La comida está rica","Estoy en casa","Estoy cansado"],"item":{"t":"¿Cómo estás?","tr":"Comment vas-tu ?"}},
  {"kind":"pairs","pairs":[{"id":0,"t":"¿Dónde estás?","tr":"Où es-tu ?"},{"id":1,"t":"Estoy bien","tr":"Je vais bien"},{"id":2,"t":"Estoy en casa","tr":"Je suis à la maison"},{"id":3,"t":"¿Cómo estás?","tr":"Comment vas-tu ?"},{"id":4,"t":"Estoy cansado","tr":"Je suis fatigué"}],"left":[1,2,4,0,3],"right":[0,4,1,2,3]},
  {"kind":"new","item":{"t":"Estamos juntos","tr":"Nous sommes ensemble"}},
  {"kind":"new","item":{"t":"La comida está rica","tr":"Le repas est délicieux"}},
  {"kind":"qcm","reverse":false,"prompt":"Está aquí","answer":"Il / elle est ici","choices":["Je suis fatigué","Nous sommes ensemble","Où es-tu ?","Il / elle est ici"],"item":{"t":"Está aquí","tr":"Il / elle est ici"}},
  {"kind":"qcm","reverse":true,"prompt":"Le repas est délicieux","answer":"La comida está rica","choices":["¿Cómo estás?","Estamos juntos","¿Dónde estás?","La comida está rica"],"item":{"t":"La comida está rica","tr":"Le repas est délicieux"}},
  {"kind":"pairs","pairs":[{"id":0,"t":"Estamos juntos","tr":"Nous sommes ensemble"},{"id":1,"t":"Estoy contento","tr":"Je suis content"},{"id":2,"t":"Estoy un poco enfermo","tr":"Je suis un peu malade"},{"id":3,"t":"La comida está rica","tr":"Le repas est délicieux"},{"id":4,"t":"Está aquí","tr":"Il / elle est ici"}],"left":[3,1,2,4,0],"right":[4,2,1,3,0]},
  {"kind":"qcm","reverse":false,"prompt":"Está aquí","answer":"Il / elle est ici","choices":["Je suis un peu malade","Il / elle est ici","Où es-tu ?","Je vais bien"],"item":{"t":"Está aquí","tr":"Il / elle est ici"}},
  {"kind":"qcm","reverse":true,"prompt":"Comment vas-tu ?","answer":"¿Cómo estás?","choices":["Está aquí","Estoy cansado","Estoy bien","¿Cómo estás?"],"item":{"t":"¿Cómo estás?","tr":"Comment vas-tu ?"}},
  {"kind":"tiles","prompt":"Estoy bien","item":{"t":"Je vais bien"},"native":true,"tiles":["repas","vais","bien","Où","Je"]},
  {"kind":"tiles","prompt":"Estoy en casa","item":{"t":"Je suis à la maison"},"native":true,"tiles":["la","à","bien","Je","maison","suis","Où"]},
  {"kind":"drill","prompt":"Avec « nosotros » : Estoy en casa","answer":"Estamos en casa","choices":["Estamos en casa","Estás en casa","Están en casa"]},
  {"kind":"tiles","prompt":"Nous sommes ensemble","item":{"t":"Estamos juntos","tr":"Nous sommes ensemble"},"native":false,"tiles":["juntos","casa","poco","Estamos"]},
  {"kind":"tiles","prompt":"Je suis content","item":{"t":"Estoy contento","tr":"Je suis content"},"native":false,"tiles":["aquí","contento","estás","Estoy"]},
  {"kind":"tiles","prompt":"Je suis un peu malade","item":{"t":"Estoy un poco enfermo","tr":"Je suis un peu malade"},"native":false,"tiles":["poco","Cómo","enfermo","un","Está","Estoy"]},
  {"kind":"tiles","prompt":"Où es-tu ?","item":{"t":"¿Dónde estás?","tr":"Où es-tu ?"},"native":false,"tiles":["estás","aquí","bien","Dónde"]}
]
