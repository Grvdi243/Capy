import {lines as es} from './es.js'

// Chaque réponse est aussi utilisable en situation dans le village.
export const exercises=[
 {place:'La Treille',goal:'Salue Merveille à ton tour.',prompt:es.hello,
  answer:es.helloBack,options:[es.thankYou,es.helloBack,es.farewellNow],tip:'Hola pour saluer, hasta luego pour prendre congé.'},
 {place:'Les halles',goal:'Confirme que tu apportes le panier et tends-le à Junior.',prompt:es.market,
  answer:es.deliver,options:[es.deliver,es.denial,es.sell],tip:'Aquí veut dire « ici ». Aquí está permet de présenter un objet.'},
 {place:'Le beffroi',goal:'Demande à Alma de parler plus lentement.',prompt:es.dictation,
  answer:es.slower,options:[es.thankYou,es.repeat,es.slower],tip:'Repetir signifie répéter. Más despacio précise le rythme.'},
 {place:'La place',goal:'Demande à Lina ce dont elle a besoin.',prompt:es.thirst,
  answer:es.need,options:[es.hungry,es.need,es.laterOn],tip:'¿Qué necesitas? sert à proposer de l’aide sans deviner le besoin.'},
 {place:'Les Bruyères',goal:'Commande de l’eau pour Lina.',prompt:es.welcome,
  answer:es.askWater,options:[es.askWater,es.nothing,es.askChair],tip:'Ajoute por favor après ce que tu demandes.'},
 {place:'Les Bruyères',goal:'Demande le prix du fauteuil vert.',prompt:es.chair,
  answer:es.sell,options:[es.buy,es.budget,es.sell],tip:'¿Cuánto cuesta? permet de se renseigner avant de décider.'}
]

export function learned(ids){
 return exercises.map(e=>e.answer.id).filter(id=>Array.isArray(ids)&&ids.includes(id))
}
