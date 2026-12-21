/** Well-known fitting verses per theme, written down before looking at any results. */
export const THEMES: { en: string; pt: string; expected: string[] }[] = [
  {
    en: "I'm afraid of losing my job",
    pt: "tô com medo de perder meu emprego",
    expected: ["MAT.6.25", "MAT.6.31", "MAT.6.34", "PHP.4.6", "PHP.4.19", "1PE.5.7", "ISA.41.10", "HEB.13.5", "PSA.37.25", "LUK.12.22", "LUK.12.29"],
  },
  {
    en: "my father died and I miss him so much",
    pt: "meu pai morreu e sinto muita falta dele",
    expected: ["PSA.34.18", "MAT.5.4", "REV.21.4", "JHN.11.25", "JHN.14.1", "JHN.14.18", "1TH.4.13", "1TH.4.14", "PSA.27.10", "PSA.147.3", "PSA.23.4", "2CO.1.4"],
  },
  {
    en: "I feel anxious all the time and can't sleep",
    pt: "vivo ansioso e não consigo dormir",
    expected: ["PHP.4.6", "PHP.4.7", "1PE.5.7", "PSA.4.8", "MAT.6.25", "MAT.6.34", "MAT.11.28", "PSA.94.19", "PRO.3.24", "PSA.127.2", "PRO.12.25", "PSA.55.22"],
  },
  {
    en: "I'm so thankful for everything I have",
    pt: "sou muito grato por tudo que tenho",
    expected: ["1TH.5.18", "PSA.107.1", "PSA.118.1", "PSA.136.1", "PSA.103.2", "EPH.5.20", "COL.3.17", "PSA.9.1", "JAS.1.17", "PSA.100.4", "PSA.116.12", "PSA.138.1", "2CO.9.15"],
  },
  {
    en: "how can I forgive someone who hurt me?",
    pt: "como perdoar alguém que me machucou?",
    expected: ["EPH.4.32", "COL.3.13", "MAT.6.14", "MAT.6.15", "MAT.18.21", "MAT.18.22", "MAT.18.35", "MRK.11.25", "LUK.6.37", "LUK.17.3", "LUK.17.4", "LUK.23.34"],
  },
  {
    en: "I did something terrible and feel guilty",
    pt: "fiz uma coisa horrível e me sinto culpado",
    expected: ["1JN.1.9", "PSA.51.1", "PSA.51.2", "PSA.51.3", "PSA.51.4", "PSA.32.5", "ROM.8.1", "ISA.1.18", "PSA.103.12", "PSA.38.4", "PSA.38.18", "PSA.51.10"],
  },
  {
    en: "I feel completely alone",
    pt: "me sinto completamente sozinho",
    expected: ["PSA.25.16", "PSA.68.6", "DEU.31.6", "DEU.31.8", "HEB.13.5", "JHN.14.18", "MAT.28.20", "PSA.27.10", "ISA.41.10", "JHN.16.32", "PSA.102.7", "PSA.142.4", "JOS.1.9"],
  },
  {
    en: "I don't know which decision to make",
    pt: "não sei que decisão tomar",
    expected: ["JAS.1.5", "PRO.3.5", "PRO.3.6", "PSA.32.8", "PSA.119.105", "PRO.16.9", "PRO.16.3", "ISA.30.21", "PSA.25.4", "PSA.143.8", "PRO.11.14", "PRO.15.22", "JER.10.23"],
  },
  {
    en: "I'm exhausted and want to give up",
    pt: "estou exausto e quero desistir",
    expected: ["MAT.11.28", "ISA.40.29", "ISA.40.30", "ISA.40.31", "GAL.6.9", "2CO.4.8", "2CO.4.16", "2TH.3.13", "HEB.12.3", "PSA.73.26", "1KI.19.4", "2CO.12.9"],
  },
];

/** Search phrases written by Claude Haiku from the questions alone, without seeing the expected verses. */
export const PHRASES: Record<string, string[]> = {
  "I'm afraid of losing my job": [
    "God provides for those who trust Him in uncertain times",
    "Do not worry, the Lord will provide for all your needs",
    "Be strong and courageous, I am with you wherever you go",
    "Trust in the Lord with all your heart in uncertain times"
  ],
  "tô com medo de perder meu emprego": [
    "Deus cuida do meu sustento e não me deixa desamparado",
    "Não temas, porque o Senhor provê o que preciso no trabalho",
    "Sê forte e corajoso, pois Deus está comigo em cada passo",
    "Confiar no Senhor e entregar a ele minhas preocupações financeiras"
  ],
  "my father died and I miss him so much": [
    "God comforts those who grieve and are brokenhearted",
    "Sorrow lasts for a night but joy comes with the morning",
    "Those who mourn can find comfort and hope in God",
    "Hope of meeting again in heaven for those who believed"
  ],
  "meu pai morreu e sinto muita falta dele": [
    "Deus consola os que choram e têm o coração ferido",
    "A tristeza dura uma noite, mas a alegria vem pela manhã",
    "Os que creem na ressurreição têm esperança de reencontro",
    "Deus está perto de quem tem o coração quebrantado"
  ],
  "I feel anxious all the time and can't sleep": [
    "Bring every worry to God in prayer and thanksgiving",
    "The peace of God calms the heart and mind",
    "Rest and quiet sleep come from trusting God",
    "God cares for you, so cast your anxieties on Him"
  ],
  "vivo ansioso e não consigo dormir": [
    "Entregue suas preocupações a Deus porque ele cuida de você",
    "Paz de Deus acalma o coração e a mente em oração",
    "Descanso e sono tranquilo vêm de confiar em Deus",
    "Não se preocupe com nada, leve tudo a Deus em oração"
  ],
  "I'm so thankful for everything I have": [
    "Give thanks to God in all circumstances, for He is good",
    "Every good gift comes from above, blessings to celebrate",
    "A grateful heart praises God for his faithful love",
    "Thanksgiving opens the heart to see God's daily blessings"
  ],
  "sou muito grato por tudo que tenho": [
    "Dai graças ao Senhor em todas as circunstâncias da vida",
    "Todo bom presente vem do alto, de Deus que é bondoso",
    "Um coração grato louva a Deus pela sua fidelidade",
    "Agradecer abre o coração para ver as bênçãos de Deus"
  ],
  "how can I forgive someone who hurt me?": [
    "Forgiveness frees the heart as God forgave us first",
    "Bear with others and forgive as the Lord forgave you",
    "Letting go of resentment and trusting God to judge",
    "Love keeps no record of wrongs and endures patiently"
  ],
  "como perdoar alguém que me machucou?": [
    "Perdoar como Deus nos perdoou e libertar o coração",
    "Suportar uns aos outros com amor e paciência",
    "Deixar a mágoa ir e confiar a justiça a Deus",
    "O amor não guarda rancor e suporta com paciência"
  ],
  "I did something terrible and feel guilty": [
    "God forgives those who confess and turn away from wrongdoing",
    "Guilt can be lifted through repentance and God's mercy",
    "New mercy each morning, a fresh start is possible with God",
    "God cleanses a guilty conscience and restores peace"
  ],
  "fiz uma coisa horrível e me sinto culpado": [
    "Deus perdoa quem se arrepende e volta com sinceridade",
    "A misericórdia de Deus renova e oferece um novo começo",
    "Confessar o erro traz alívio e a graça de Deus restaura",
    "Deus limpa a consciência culpada e devolve a paz"
  ],
  "I feel completely alone": [
    "God is close to the brokenhearted and never abandons",
    "I am never alone, God walks with me always",
    "God sets the lonely in families and gives companionship",
    "Nothing can separate me from the love of God"
  ],
  "me sinto completamente sozinho": [
    "Deus está perto de quem está abatido e triste",
    "Nunca estou só, Deus caminha comigo todos os dias",
    "Deus dá companhia e família aos que vivem sozinhos",
    "Nada pode me separar do amor de Deus"
  ],
  "I don't know which decision to make": [
    "God gives wisdom generously to anyone who asks",
    "Trust God and he will guide your steps on the path",
    "Seek God's counsel before choosing the way forward",
    "Entrust your plans to God and let him direct your path"
  ],
  "não sei que decisão tomar": [
    "Deus dá sabedoria generosamente a quem pede com fé",
    "Confie em Deus e ele mostrará o caminho certo",
    "Busque a orientação de Deus antes de escolher o caminho",
    "Entregue seus planos a Deus e ele conduzirá seus passos"
  ],
  "I'm exhausted and want to give up": [
    "God gives strength to the weary and renews tired hearts",
    "Those who wait on the Lord will find renewed strength",
    "Do not grow weary in doing good, reward comes in time",
    "Lean on God when you are tired and cannot go on"
  ],
  "estou exausto e quero desistir": [
    "Deus dá força a quem está cansado e sem energia",
    "Quem espera no Senhor recupera as forças e renova",
    "Não desanime de fazer o bem, a recompensa virá no tempo certo",
    "Apoie-se em Deus quando não aguentar mais seguir"
  ]
};
