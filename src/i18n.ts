import type { AppLanguage, NeedLevel, Priority, WalletKind } from './db'

export type Translator = (fr: string, mg: string) => string
export const makeTranslator = (language: AppLanguage): Translator => (fr, mg) => language === 'mg' ? mg : fr
export const localeFor = (language: AppLanguage) => language === 'mg' ? 'mg-MG' : 'fr-FR'

/*
  Ny dikan-teny eto dia natao araka ny hevitra sy ny fampiasana azy ao amin'ny app,
  fa tsy fandikana teny tsirairay. Ireo teny efa mahazatra na tsy manana teny Malagasy
  mazava (JIRAMA, PIN, Internet, Mobile Money, MVola, Orange Money, Airtel Money,
  Budget amin'ny toe-javatra sasany, notifications, sauvegarde...) dia avela na afangaro
  amin'ny Malagasy mba tsy hampisafotofoto ny mpampiasa.
*/
const mgUi: Record<string, string> = {
  'Gérez mieux votre foyer': 'Tantano tsara ny fiainan’ny tokantranonao',
  "Votre argent, jusqu'à la prochaine rentrée": "Ny volanao, mandra-pidiran’ny vola manaraka",
  'Dépense / Revenu': 'Vola nivoaka / Vola niditra',
  'Filtres avancés': 'Sivana fanampiny',
  'Réglages du budget': 'Fanitsiana ny tetibola',
  'Note (facultatif)': 'Fanamarihana (tsy voatery)',
  'Plus d’options': 'Safidy fanampiny',

  'Navigation principale': 'Fizarana lehibe',
  'Accueil': 'Fandraisana', 'Budget': 'Tetibola', 'Foyer': 'Tokantrano', 'Plus': 'Hafa',
  'Argent réellement disponible': 'Vola tena azonao ampiasaina',
  "Jusqu'à la rentrée": 'Mandra-pahatongan’ny vola manaraka',
  'Budget conseillé / jour': 'Vola azo lanina isan’andro',
  'Tous portefeuilles': 'Vola rehetra anananao',
  'Épargne réservée': 'Vola natokana tsy tokony holaniana',
  'Mes portefeuilles': 'Toerana itehirizanao vola',
  'Prochaines rentrées': 'Vola andrasana hiditra',
  'Aucune rentrée prévue.': 'Tsy mbola misy vola andrasana voasoratra.',
  'Prévu': 'Andrasana',
  'À surveiller': 'Zavatra mila tandremana',
  "Rien d'urgent pour le moment.": 'Tsy misy zavatra maika amin’izao.',
  'Échéance': 'Daty tokony handoavana', 'Stock': 'Tahiry', 'À payer': 'Mbola aloa', 'Rappel': 'Fampahatsiahivana',
  "Objectifs d'épargne": 'Tanjona fitahirizam-bola',
  "Horizon du budget": 'Fe-potoana iantefan’ny tetibola',
  "Prochaine rentrée d'argent": 'Daty andrasana hidiran’ny vola manaraka',
  'Charges déjà réservées': 'Vola efa natokana ho amin’ny adidy',
  'Enregistrer': 'Tehirizo', 'Disponible réel': 'Vola tena azo ampiasaina', 'Par jour': 'Isan’andro',
  'Ajouter un mouvement': 'Ampidiro ny vola nivoaka na niditra',
  'Dépense': 'Vola nivoaka', 'Revenu': 'Vola niditra', 'Dépenses': 'Vola nivoaka', 'Revenus': 'Vola niditra',
  'Montant': 'Vola', 'Portefeuille': 'Portefeuille', 'Catégorie': 'Sokajy',
  'Membre du foyer (facultatif)': 'Olona ao an-tokantrano (raha ilaina)',
  'Membre du foyer': 'Olona ao an-tokantrano', 'Dépense commune': 'Fandaniana iombonana',
  'Niveau de besoin': 'Hamehana / maha-ilaina azy', 'Note': 'Fanamarihana', 'Ajouter': 'Ampio',
  'Historique': 'Tantaran’ny vola', 'Rechercher': 'Karohy', 'Type': 'Karazany', 'Tous': 'Rehetra',
  'Modifier le mouvement': 'Ovay ity vola niditra/nivoaka ity', 'Date': 'Daty', 'Annuler': 'Aoka ihany',
  'Modifier': 'Ovay', 'Supprimer': 'Fafao', 'Aucun mouvement.': 'Tsy mbola misy vola niditra na nivoaka voasoratra.',
  'Ajouter une dette': 'Ampidiro Trosa', 'Dettes': 'Trosa', 'Dette': 'Trosa', 'Dette à payer': 'Trosa tokony haloanao', 'Mes dettes et créances': 'Trosa voasoratra', 'Je dois': 'Izaho no manana trosa', 'On me doit': 'Misy manana trosa amiko',
  'Personne': 'Olona', 'Portefeuille au règlement': 'Portefeuille hampiasaina rehefa voaloa',
 'Réglé': 'Efa vita', 'À régler': 'Mbola tsy vita', 'Aucune dette enregistrée.': 'Tsy mbola misy Trosa voasoratra.',
  'Budget familial': 'Fandanian’ny tokantrano', 'Nom / surnom': 'Anarana / fiantsoana', 'Rôle': 'Andraikitra ao an-trano',
  'Ajouter un membre': 'Ampio olona', 'Actif': 'Ampiasaina', 'Masqué': 'Nafenina',
  'Provisions': 'Tahirin-tsakafo sy entana an-trano', 'Produit': 'Entana', 'Quantité': 'Habetsahana', 'Unité': 'Fatra',
  'Consommation / jour': 'Fampiasana isan’andro', 'Aucune provision.': 'Tsy mbola misy tahiry voasoratra.',
  'Budget marché': 'Vola natokana ho an’ny tsena', 'Plafond': 'Fetra farany', 'Période': 'Fe-potoana',
  'Par semaine': 'Isan-kerinandro', 'Par mois': 'Isam-bolana', 'Enregistrer le budget marché': 'Tehirizo ny vola natokana ho an’ny tsena',
  'Reste': 'Sisa', 'Budget respecté': 'Mbola ao anatin’ny vola natokana', 'Budget dépassé': 'Nihoatra ny vola natokana',
  'Suivi des prix': 'Fanarahana ny fiovan’ny vidiny', 'Prix payé': 'Vidiny naloa', 'Marché / lieu': 'Tsena / toerana',
  'Enregistrer le prix': 'Tehirizo ny vidiny', 'Aucun prix enregistré.': 'Tsy mbola misy vidiny voasoratra.',
  'Liste de courses': 'Lisitra hovidiana', 'Prix estimé': 'Vidiny vinavinaina', 'Priorité': 'Laharam-pahamehana',
  'Total restant': 'Fitambarany mbola hovidiana', 'Disponible': 'Vola azo ampiasaina',
  'Statistiques du mois': 'Famintinana ny volana', 'Résultat du mois': 'Vola sisa / tsy ampy amin’ity volana ity',
  'Principales dépenses': 'Fandaniana be indrindra', 'Par membre du foyer': 'Araka ny olona ao an-tokantrano',
  'Mode Mois difficile': 'Raha tery ny vola', 'Indispensable ce mois': 'Tsy azo ialana amin’ity volana ity',
  'Reportable ce mois': 'Azo ahemotra amin’ity volana ity', 'Budget en déficit': 'Tsy ampy ny vola',
  'Marge très faible': 'Kely dia kely sisa ny elanelam-bola', 'Budget encore maîtrisable': 'Mbola azo fehezina ny fandaniana',
  'Puis-je acheter ça ?': 'Mahazaka an’ity ve ny volako?', 'Prix': 'Vidiny',
  'Langue / Fiteny': 'Fiteny / Langue', 'Apparence': 'Endriky ny app', 'Système': 'Araka ny téléphone', 'Sombre': 'Maizina', 'Clair': 'Mazava',
  "Protection de l'application": 'Fiarovana ny app', 'PIN activé': 'Mandeha ny PIN', 'Désactiver le PIN': 'Esory ny PIN',
  'Nouveau PIN (4 à 8 chiffres)': 'PIN vaovao (isa 4 hatramin’ny 8)', 'Confirmer le PIN': 'Avereno soratana ny PIN',
  'Activer le verrouillage': 'Alefaso ny fiarovana PIN', 'Portefeuilles': 'Portefeuilles', 'Nom': 'Anarana',
  'Solde initial': 'Vola eo am-piandohana', 'Ajouter un portefeuille': 'Ampio portefeuille',
  'Transfert entre portefeuilles': 'Famindrana vola eo amin’ny portefeuilles', 'Depuis': 'Avy amin’ny', 'Vers': 'Ho any amin’ny',
  'Frais éventuels': 'Frais raha misy', 'Transférer': 'Afindrao',
  "Rentrées d'argent prévues": 'Vola andrasana hiditra', 'Montant attendu': 'Vola andrasana', 'Date prévue': 'Daty andrasana',
  'Portefeuille à la réception': 'Portefeuille handraisana azy', 'Ajouter la rentrée prévue': 'Ampio ny vola andrasana',
  'Reçu': 'Efa voaray', 'Marquer reçu': 'Mariho fa voaray', 'Objectif': 'Tanjona', 'Montant cible': 'Vola kendrena',
  'Déjà mis de côté': 'Efa natokana', 'Date cible': 'Daty kendrena', "Considérer l'épargne comme non dépensable": 'Ataovy vola natokana tsy azo laniana ity tahiry ity',
  "Créer l'objectif": 'Mamorona tanjona', "Ajouter à l'épargne": 'Ampio ny vola tahirizina', 'Aucun objectif.': 'Tsy mbola misy tanjona fitahirizana.',
  'JIRAMA — eau et électricité': 'JIRAMA — rano sy électricité', 'Service': 'Service', 'Référence client / compteur': 'Référence client / compteur',
  'Ancien index': 'Index teo aloha', 'Nouvel index': 'Index vaovao', 'Montant de la facture': 'Vola amin’ny facture',
  'Date / échéance': 'Daty / échéance', 'Portefeuille prévu': 'Portefeuille kasaina handoavana', 'Référence de paiement': 'Référence de paiement',
  'Enregistrer JIRAMA': 'Tehirizo ny JIRAMA', 'Payée': 'Efa voaloa', 'Aucun relevé JIRAMA.': 'Tsy mbola misy relevé JIRAMA.',
  'Factures': 'Factures', 'Aucune facture.': 'Tsy mbola misy facture voasoratra.',
  'Rappels': 'Fampahatsiahivana', 'À faire': 'Mbola hatao', 'Fait': 'Vita',
  'Alertes intelligentes': 'Fampitandremana manan-danja', "Aucune alerte importante aujourd'hui.": 'Tsy misy fampitandremana lehibe androany.',
  'Calendrier des échéances': 'Daty manan-danja sy fandoavana', 'Aucune échéance à venir.': 'Tsy misy échéance akaiky voasoratra.',
  'Notifications locales': 'Notifications ao amin’ny téléphone', 'Activer / synchroniser les notifications': 'Alefaso / ampifanaraho ny notifications',
  'Sauvegarde et restauration': 'Sauvegarde sy famerenana angona', 'Exporter une sauvegarde': 'Tehirizo ho fichier ny sauvegarde',
  'Restaurer un fichier': 'Avereno avy amin’ny fichier', 'À propos': 'Momba ny app', 'Version': 'Version', 'Données': 'Angona',
  'Compte': 'Kaonty', 'Internet': 'Internet', 'Stockées sur ce téléphone': 'Voatahiry ato amin’ity téléphone ity',
  'Aucun compte requis': 'Tsy mila kaonty', 'Fonctions essentielles hors ligne': 'Miasa offline ny asa fototra',
  "Revoir l’introduction": 'Asehoy indray ny fanombohana',
  'Du': 'Manomboka', 'Au': 'Hatramin’ny', 'Réinitialiser les filtres': 'Esory ny sivana rehetra',
  'Note, catégorie...': 'Fanamarihana, sokajy...', 'Faible': 'Kely sisa',
  'Aucun rappel.': 'Tsy mbola misy fampahatsiahivana.',
  'Facultatif': 'Raha ilaina',
  'Le mode Système suit automatiquement le thème de ton téléphone.': 'Raha misafidy “Araka ny téléphone” ianao dia hanaraka ho azy ny mode mazava na maizina ampiasain’ny téléphone.',
  "Le PIN est conservé uniquement sous forme d'empreinte dérivée (PBKDF2) sur ce téléphone. Aucune donnée n'est envoyée sur Internet.": 'Ny PIN dia tsy tehirizina ho isa vakiana mivantana fa tehirizina ho empreinte PBKDF2 ato amin’ity téléphone ity ihany. Tsy alefa amin’ny Internet ny angonao.',
  "Un transfert ne compte pas comme une dépense. Seuls les frais diminuent ton argent total.": 'Ny famindrana vola avy amin’ny portefeuille iray mankany amin’ny iray hafa dia tsy fandaniana. Ny frais ihany no tena mampihena ny volanao.',
  "Une facture JIRAMA non payée est réservée dans le calcul de l'argent réellement disponible. Quand tu la marques payée, Tokantranoko crée automatiquement la dépense.": 'Raha mbola tsy voaloa ny facture JIRAMA dia atokana ao amin’ny kajy ilay vola ka tsy raisina ho vola malalaka azo laniana. Rehefa marihinao fa voaloa dia ampidirin’i Tokantranoko ho fandaniana ho azy.',
  "Les prochains paiements, rappels et rentrées sont regroupés ici.": 'Eto no ahitanao miaraka ireo vola tokony haloana, fampahatsiahivana ary vola andrasana hiditra.',
  "Dans l'APK Android, les rappels peuvent déclencher une notification locale sans Firebase ni connexion Internet.": 'Ao amin’ny APK Android dia afaka mampandre anao mivantana amin’ny téléphone ny rappel, na dia tsy misy Firebase sy Internet aza.',
  'La sauvegarde complète reste un fichier JSON local. Elle contient les finances, dettes, stocks, JIRAMA, famille, rappels et réglages.': 'Ny sauvegarde feno dia fichier JSON tehirizinao eo an-toerana. Ao anatiny ny vola, Trosa, tahiry, JIRAMA, fianakaviana, rappels ary réglages.',
  "Une somme qu'on vous doit n'est ajoutée au budget qu'au moment où vous la marquez comme reçue.": 'Ny vola mbola any amin’olona dia tsy isaina ho vola azonao ampiasaina raha tsy efa tena voaray sy nomarihinao ho voaray.',
  'Dans Budget, tu peux maintenant associer chaque dépense à un membre ou la laisser comme dépense commune.': 'Ao amin’ny Tetibola dia azonao lazaina hoe iza ao an-tokantrano no nandany ilay vola, na avela ho fandaniana iombonana.',
  'Pour alimenter ce suivi, choisis la catégorie': 'Mba hahafahan’ity fanaraha-maso ity manao kajy dia safidio ny sokajy',
  'lorsque tu saisis une dépense dans Budget.': 'rehefa mampiditra vola nivoaka ao amin’ny Tetibola.',
  'Ex. Compte BOA': 'Ohatra: Compte BOA', 'Ex. Parent, enfant, étudiant...': 'Ohatra: Ray aman-dreny, zanaka, mpianatra...',
  'Ex. Maman, Fara, Papa': 'Ohatra: Neny, Fara, Dada', 'Ex. dépôt MVola': 'Ohatra: dépôt MVola',
  'Ex. Analakely, quartier...': 'Ohatra: Analakely, fokontany...', 'À compléter si besoin': 'Fenoy raha ilaina',
  'Loyer, JIRAMA, écolage...': 'Hofan-trano, JIRAMA, écolage...', 'Salaire, vente, prestation...': 'Karama, varotra, asa/service...',
  'Écolage, urgence, téléphone...': 'Écolage, vonjy taitra, téléphone...',
  'Ajoute les membres du foyer pour suivre les dépenses par personne.': 'Ampidiro ireo olona ao an-tokantrano raha tianao ho hita hoe iza no tena mandany sy amin’inona.',
  'Définis ton budget de marché hebdomadaire ou mensuel.': 'Farito ny vola tianao tsy hihoarana amin’ny tsena, isan-kerinandro na isam-bolana.',
  'Liste vide.': 'Tsy mbola misy zavatra ao amin’ny lisitra.',
  'Dans le budget': 'Mahazaka azy ny vola', 'Dépasse le budget': 'Mihoatra ny vola azo ampiasaina',
  'Acheté': 'Efa novidina', 'À acheter': 'Mbola hovidiana', 'Nouveau': 'Vaovao', 'Stable': 'Tsy niova',
  'Indispensable': 'Tsy azo ialana', 'Important': 'Ilaina', 'Reportable': 'Azo ahemotra',
  'Haute': 'Maika', 'Moyenne': 'Antonony', 'Basse': 'Tsy maika',
  'Électricité': 'Électricité', 'Eau': 'Rano', 'Espèces': 'Vola cash', 'Banque': 'Banque', 'Autre': 'Hafa',
}

export function ui(fr: string, language: AppLanguage) {
  return language === 'mg' ? (mgUi[fr] ?? fr) : fr
}

export function translateDynamic(text: string, language: AppLanguage) {
  if (language !== 'mg') return text
  if (mgUi[text]) return mgUi[text]
  return text
    .replace(/^Facture : /, 'Facture : ')
    .replace(/ presque épuisé$/, ' efa manakaiky ho lany')
    .replace(/^Dette : /, 'Trosa : ')
    .replace(/^Stock faible : /, 'Tahiry manakaiky ho lany : ')
    .replace(/^Rentrée prévue : /, 'Vola andrasana : ')
    .replace(/^Dette à payer : /, 'Trosa tokony haloanao : ')
}

const expenseMg: Record<string, string> = {
  'Nourriture':'Sakafo','Marché':'Tsena','Transport':'Fitaterana','Téléphone':'Téléphone','Santé':'Fahasalamana','Maison':'Tokantrano',
  'Écolage':'Écolage','Loyer':'Hofan-trano','Électricité':'Électricité','Eau':'Rano','Internet':'Internet','Loisir':'Fialam-boly','Autre':'Hafa',
  'Facture payée':'Facture voaloa','Trosa payé':'Trosa naloa','Trosa reçu':'Trosa voaray','JIRAMA électricité':'JIRAMA — électricité','JIRAMA eau':'JIRAMA — rano'
}
const incomeMg: Record<string, string> = {
  'Salaire':'Karama','Vente':'Vola avy amin’ny varotra','Prime':'Prime','Travail / Service':'Asa / Service',
  'Remboursement reçu':'Vola naverina taminao','Mobile Money reçu':'Mobile Money voaray','Aide / Cadeau':'Fanampiana / fanomezana','Autre revenu':'Vola miditra hafa'
}
export function categoryLabel(category: string, language: AppLanguage) {
  if(language==='mg') return expenseMg[category] ?? incomeMg[category] ?? category
  const debtFr: Record<string,string>={'Trosa payé':'Dette remboursée','Trosa reçu':'Dette reçue'}
  return debtFr[category] ?? category
}
export function needLevelLabel(level: NeedLevel | undefined, language: AppLanguage) {
  if (language === 'mg') return level === 'essential' ? 'Tsy azo ialana' : level === 'postponable' ? 'Azo ahemotra' : 'Ilaina'
  return level === 'essential' ? 'Indispensable' : level === 'postponable' ? 'Reportable' : 'Important'
}
export function priorityLabel(priority: Priority, language: AppLanguage) {
  if (language === 'mg') return priority === 'haute' ? 'Maika' : priority === 'basse' ? 'Tsy maika' : 'Antonony'
  return priority === 'haute' ? 'Haute' : priority === 'basse' ? 'Basse' : 'Moyenne'
}
export function walletKindLabel(kind: WalletKind, language: AppLanguage) {
  const fr: Record<WalletKind,string>={cash:'Espèces',mvola:'MVola',orange:'Orange Money',airtel:'Airtel Money',bank:'Banque',other:'Autre'}
  const mg: Record<WalletKind,string>={cash:'Vola cash',mvola:'MVola',orange:'Orange Money',airtel:'Airtel Money',bank:'Banque',other:'Hafa'}
  return language === 'mg' ? mg[kind] : fr[kind]
}
export function formatDate(date: string | Date, language: AppLanguage) {
  const d=typeof date==='string'?new Date(date):date
  if(Number.isNaN(d.getTime())) return typeof date==='string'?date:''
  try{return new Intl.DateTimeFormat(localeFor(language),{day:'2-digit',month:'2-digit',year:'numeric'}).format(d)}catch{return new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d)}
}
