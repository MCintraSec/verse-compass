import type { Language } from "../src/lib/language";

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

/**
 * Two more per question, because the site now asks for six. Written later by Claude Opus, which
 * had seen the expected verses, so the results with them are not independent.
 */
export const EXTRA_PHRASES: Record<string, string[]> = {
  "I'm afraid of losing my job": ["God feeds the birds and will also take care of you", "Give your worries to God because he cares for you"],
  "tô com medo de perder meu emprego": ["Não fique ansioso com o que vai comer ou vestir amanhã", "Deus alimenta os pássaros e também cuida de você"],
  "my father died and I miss him so much": ["God will wipe away every tear and end death", "God is a father to those who have lost theirs"],
  "meu pai morreu e sinto muita falta dele": ["Deus enxugará toda lágrima e a morte acabará", "Deus é pai dos que perderam o pai"],
  "I feel anxious all the time and can't sleep": ["You can lie down in peace because God keeps you safe", "Do not worry about tomorrow"],
  "vivo ansioso e não consigo dormir": ["Deito em paz e durmo porque Deus me protege", "Não se preocupe com o dia de amanhã"],
  "I'm so thankful for everything I have": ["How can I repay the Lord for all he has done for me", "My soul, do not forget any of God's blessings"],
  "sou muito grato por tudo que tenho": ["Como posso retribuir ao Senhor tudo o que ele me fez", "Minha alma, não esqueça nenhum dos benefícios de Deus"],
  "how can I forgive someone who hurt me?": ["How many times must I forgive someone who wrongs me", "Father, forgive them, they do not know what they do"],
  "como perdoar alguém que me machucou?": ["Quantas vezes devo perdoar quem me fez mal", "Pai, perdoa, porque eles não sabem o que fazem"],
  "I did something terrible and feel guilty": ["Have mercy on me God and wash away my sin", "There is no condemnation for those who belong to Christ"],
  "fiz uma coisa horrível e me sinto culpado": ["Tenha misericórdia de mim, Deus, e lave o meu pecado", "Não há condenação para quem está em Cristo"],
  "I feel completely alone": ["Turn to me Lord, for I am lonely and hurting", "Even if my parents leave me God takes me in"],
  "me sinto completamente sozinho": ["Volte-se para mim, Senhor, porque estou só e aflito", "Mesmo que pai e mãe me abandonem, Deus me acolhe"],
  "I don't know which decision to make": ["Show me, Lord, the way I should go", "Plans succeed when you listen to good advice"],
  "não sei que decisão tomar": ["Mostra-me, Senhor, o caminho que devo seguir", "Os planos dão certo quando se ouvem bons conselhos"],
  "I'm exhausted and want to give up": ["Come and rest from your heavy burdens", "A worn out man asked God to end it and was given food and rest"],
  "estou exausto e quero desistir": ["Venha descansar de tudo o que pesa sobre você", "Meu corpo e meu coração fraquejam, mas Deus é minha força"],
};

export interface Case {
  language: Language;
  question: string;
  expected: string[];
  phrases: string[];
}

/**
 * The 26 real situations of the eval. Phrases and expected verses were written by Claude Opus in
 * one go, before any result was seen. They share an author, so use them to compare settings, not
 * as a score of the live site.
 */
export const SITUATIONS: Case[] = [
  {
    language: "en",
    question: "I'm scared of the surgery I have next week",
    expected: ["ISA.41.10", "ISA.41.13", "PSA.56.3", "PSA.23.4", "PHP.4.6", "PHP.4.7", "1PE.5.7", "JOS.1.9", "PSA.46.1", "PSA.27.1", "ISA.43.2", "JHN.14.27", "PSA.34.4", "2TI.1.7", "PSA.121.1", "PSA.121.2"],
    phrases: [
      "God is with you and holds your hand when you are afraid",
      "Bring your fear to God in prayer and receive his peace",
      "The Lord protects and sustains you through danger",
      "Someone who was afraid chose to trust God",
      "God heals and restores the sick",
      "Be strong and brave because God goes with you",
    ],
  },
  {
    language: "pt",
    question: "tô com medo de perder meu emprego",
    expected: ["MAT.6.25", "MAT.6.26", "MAT.6.31", "MAT.6.33", "MAT.6.34", "PHP.4.6", "PHP.4.19", "1PE.5.7", "ISA.41.10", "HEB.13.5", "PSA.37.25", "LUK.12.22", "PSA.55.22", "PSA.23.1"],
    phrases: [
      "Deus cuida de você e supre tudo o que precisa",
      "Não fique ansioso com o dia de amanhã nem com o sustento",
      "Entregue suas preocupações a Deus em oração",
      "Deus nunca abandona quem confia nele",
      "Deus alimenta os pássaros e também cuida de você",
      "Quem confia no Senhor não passa falta",
    ],
  },
  {
    language: "en",
    question: "my mom passed away last month and the house feels empty",
    expected: ["PSA.34.18", "MAT.5.4", "REV.21.4", "JHN.11.25", "JHN.14.1", "JHN.14.2", "JHN.14.18", "1TH.4.13", "1TH.4.14", "PSA.147.3", "PSA.23.4", "2CO.1.3", "2CO.1.4", "ISA.66.13", "JHN.16.22", "PSA.30.5"],
    phrases: [
      "God is close to those whose heart is broken",
      "Those who mourn will be comforted",
      "There is hope of life after death for those we lost",
      "God comforts like a mother comforts her child",
      "God will wipe away every tear and end death",
      "Weeping lasts for a while but joy returns",
    ],
  },
  {
    language: "pt",
    question: "perdi meu filho e não sei como continuar",
    expected: ["PSA.34.18", "MAT.5.4", "REV.21.4", "JHN.11.25", "JHN.14.1", "1TH.4.13", "1TH.4.14", "PSA.147.3", "PSA.23.4", "2CO.1.3", "2CO.1.4", "2SA.12.23", "PSA.73.26", "PSA.46.1", "PSA.30.5", "JOB.1.21", "JHN.11.35"],
    phrases: [
      "Deus está perto de quem tem o coração quebrado",
      "Deus consola os que choram a morte de alguém",
      "Há esperança de reencontro na ressurreição",
      "Deus dá força quando o coração e o corpo não aguentam",
      "Um pai que perdeu o filho e continuou confiando em Deus",
      "Deus enxugará toda lágrima e a morte acabará",
    ],
  },
  {
    language: "en",
    question: "my mind won't stop racing at night",
    expected: ["PSA.4.8", "PRO.3.24", "PSA.127.2", "PHP.4.6", "PHP.4.7", "1PE.5.7", "PSA.94.19", "MAT.11.28", "ISA.26.3", "PSA.63.6", "PSA.55.22", "MAT.6.34", "JHN.14.27", "PSA.42.8", "PSA.16.7", "PSA.77.6"],
    phrases: [
      "You can lie down and sleep in peace because God keeps you safe",
      "God gives peace to a mind that rests on him",
      "Give your worries to God because he cares for you",
      "God comforts you when anxious thoughts multiply",
      "Remembering God in bed during the night",
      "God gives rest to his loved ones",
    ],
  },
  {
    language: "pt",
    question: "vivo ansiosa com as contas no fim do mês",
    expected: ["MAT.6.25", "MAT.6.26", "MAT.6.31", "MAT.6.32", "MAT.6.33", "MAT.6.34", "PHP.4.6", "PHP.4.7", "PHP.4.19", "1PE.5.7", "HEB.13.5", "PSA.37.25", "LUK.12.22", "PSA.55.22", "PHP.4.12", "PSA.23.1"],
    phrases: [
      "Deus supre todas as suas necessidades",
      "Não se preocupe com o que comer ou vestir amanhã",
      "Leve suas preocupações a Deus em oração e receba paz",
      "Contentar-se com o que tem, porque Deus não abandona",
      "Deus cuida até dos pássaros, e você vale mais",
      "Deus sustenta quem entrega seus fardos a ele",
    ],
  },
  {
    language: "en",
    question: "my daughter was born healthy today, I'm so grateful",
    expected: ["PSA.127.3", "PSA.139.13", "PSA.139.14", "JAS.1.17", "1SA.1.27", "PSA.107.1", "PSA.118.24", "1TH.5.18", "PSA.103.2", "PSA.126.3", "PSA.128.3", "JHN.16.21", "PSA.113.9", "PSA.118.23", "PSA.9.1", "NUM.6.24"],
    phrases: [
      "Children are a gift from God",
      "God formed the baby in her mother's womb wonderfully",
      "Every good gift comes from God",
      "A mother thanks God for the child she prayed for",
      "The Lord has done great things and we are glad",
      "Give thanks to God because he is good",
    ],
  },
  {
    language: "pt",
    question: "consegui o emprego que eu tanto pedi, quero agradecer",
    expected: ["PSA.116.1", "PSA.116.12", "PSA.118.21", "PSA.107.1", "1TH.5.18", "PSA.103.2", "PSA.126.3", "PSA.34.4", "PSA.138.1", "PSA.138.3", "PSA.66.19", "PSA.66.20", "PSA.28.6", "PSA.28.7", "JAS.1.17", "PSA.9.1", "COL.3.23", "PSA.40.1"],
    phrases: [
      "Agradeço a Deus porque ele ouviu e respondeu minha oração",
      "O Senhor fez grandes coisas por nós e estamos alegres",
      "Deem graças ao Senhor porque ele é bom",
      "Todo presente bom vem de Deus",
      "Como posso retribuir ao Senhor tudo o que ele me fez",
      "Faça seu trabalho de coração, como para o Senhor",
    ],
  },
  {
    language: "en",
    question: "my best friend betrayed me and I can't let it go",
    expected: ["PSA.55.12", "PSA.55.13", "PSA.55.14", "PSA.41.9", "EPH.4.31", "EPH.4.32", "COL.3.13", "MAT.6.14", "GEN.50.20", "ROM.12.19", "MRK.11.25", "LUK.23.34", "MAT.18.21", "MAT.18.22", "PSA.34.18", "HEB.12.15", "PSA.55.22", "ROM.12.17", "ROM.12.21"],
    phrases: [
      "A close friend turned against me and it hurts more than an enemy",
      "Forgive others as God forgave you",
      "Let go of bitterness and anger and be kind",
      "Leave justice to God instead of taking revenge",
      "People meant harm but God turned it into good",
      "God heals the brokenhearted",
    ],
  },
  {
    language: "pt",
    question: "meu pai me abandonou e eu queria conseguir perdoar",
    expected: ["PSA.27.10", "PSA.68.5", "EPH.4.32", "COL.3.13", "MAT.6.14", "MRK.11.25", "LUK.6.37", "MAT.18.21", "MAT.18.22", "EPH.4.31", "JHN.14.18", "GEN.50.20", "ISA.49.15", "2CO.6.18", "LUK.23.34", "GEN.50.17"],
    phrases: [
      "Mesmo que pai e mãe me abandonem, Deus me acolhe",
      "Perdoem uns aos outros como Deus perdoou vocês",
      "Deus é pai dos que não têm pai",
      "Quantas vezes devo perdoar quem me fez mal",
      "Deus nunca esquece de você",
      "Deixe a amargura e a raiva e seja bondoso",
    ],
  },
  {
    language: "en",
    question: "I cheated on my wife and I hate myself for it",
    expected: ["PSA.51.1", "PSA.51.2", "PSA.51.3", "PSA.51.4", "PSA.51.10", "PSA.51.17", "PSA.32.5", "1JN.1.9", "PRO.28.13", "ISA.1.18", "ROM.8.1", "JHN.8.11", "PSA.103.12", "PSA.32.3", "PSA.38.18", "JAS.5.16", "JHN.8.10", "2CO.7.10"],
    phrases: [
      "Have mercy on me God and wash away my sin",
      "God forgives those who confess what they did wrong",
      "Create a clean heart in me and make me new",
      "Jesus did not condemn a person caught in adultery and told her to change",
      "Whoever confesses and turns away from sin finds mercy",
      "There is no condemnation for those who belong to Christ",
    ],
  },
  {
    language: "pt",
    question: "menti pra quem eu amo e tô com vergonha de mim",
    expected: ["PSA.51.1", "PSA.51.2", "PSA.51.3", "PSA.51.4", "PSA.51.10", "PSA.51.17", "PSA.32.5", "1JN.1.9", "PRO.28.13", "ISA.1.18", "ROM.8.1", "PSA.103.12", "EPH.4.25", "COL.3.9", "JAS.5.16", "PSA.38.18", "PRO.12.22", "PSA.34.5", "PSA.32.3"],
    phrases: [
      "Deus perdoa quem confessa o que fez de errado",
      "Falem a verdade uns com os outros e deixem a mentira",
      "Deus cria em mim um coração limpo",
      "Quem confessa e abandona o erro alcança misericórdia",
      "Deus tira a vergonha de quem olha para ele",
      "Confessem seus pecados uns aos outros",
    ],
  },
  {
    language: "en",
    question: "I moved to a new country and have no friends here",
    expected: ["DEU.31.6", "DEU.31.8", "JOS.1.9", "PSA.68.6", "HEB.13.5", "PSA.25.16", "GEN.28.15", "PSA.139.9", "PSA.139.10", "DEU.10.18", "DEU.10.19", "PSA.146.9", "LEV.19.34", "MAT.28.20", "ISA.41.10", "HEB.11.8", "HEB.11.9", "GEN.12.1", "PSA.119.19", "EXO.2.22", "MAT.25.35"],
    phrases: [
      "God is with you wherever you go",
      "God loves the foreigner and takes care of him",
      "God gives the lonely a family",
      "Someone left his country trusting God",
      "I am lonely, turn to me and be gracious",
      "Even in the farthest place God holds you",
    ],
  },
  {
    language: "pt",
    question: "me sinto invisível, ninguém me procura",
    expected: ["PSA.142.4", "PSA.27.10", "PSA.139.1", "PSA.139.2", "PSA.139.3", "GEN.16.13", "ISA.49.15", "ISA.49.16", "LUK.12.7", "LUK.12.6", "PSA.25.16", "ISA.43.4", "ISA.43.1", "MAT.10.30", "MAT.10.31", "PSA.68.6", "1SA.16.7", "PSA.34.18", "PSA.31.12", "JHN.5.7", "LUK.19.10"],
    phrases: [
      "Deus vê você e conhece cada detalhe da sua vida",
      "Você é precioso aos olhos de Deus",
      "Deus nunca se esquece de você",
      "Ninguém se importa comigo, mas o Senhor é meu refúgio",
      "Deus conhece até os cabelos da sua cabeça",
      "Deus dá uma família a quem está sozinho",
    ],
  },
  {
    language: "en",
    question: "should I take the job far from my family?",
    expected: ["JAS.1.5", "PRO.3.5", "PRO.3.6", "PSA.32.8", "PRO.16.9", "PRO.16.3", "ISA.30.21", "PSA.25.4", "PSA.143.8", "PRO.11.14", "PRO.15.22", "PSA.119.105", "JOS.1.9", "GEN.12.1", "PRO.19.21", "PSA.37.5", "PSA.121.8", "GEN.28.15", "PSA.25.12", "PRO.20.18"],
    phrases: [
      "God gives wisdom to anyone who asks",
      "Trust God and he will direct your path",
      "Listen to good advice before deciding",
      "God shows you the way you should go",
      "Someone left home because God called him",
      "God watches over your going out and coming in",
    ],
  },
  {
    language: "pt",
    question: "não sei se termino meu namoro ou não",
    expected: ["JAS.1.5", "PRO.3.5", "PRO.3.6", "PSA.32.8", "PRO.16.9", "PRO.16.3", "ISA.30.21", "PSA.25.4", "PSA.143.8", "PRO.11.14", "PRO.15.22", "PSA.119.105", "1CO.13.4", "1CO.13.5", "PRO.4.23", "PRO.19.21", "PSA.37.5", "PSA.25.12", "AMO.3.3", "COL.3.15", "PHP.1.9", "PRO.19.2"],
    phrases: [
      "Deus dá sabedoria a quem pede",
      "Confie em Deus e ele mostrará o caminho",
      "O amor verdadeiro é paciente e bondoso",
      "Guarde o seu coração acima de tudo",
      "Ouça bons conselhos antes de decidir",
      "Deus ensina o caminho que você deve seguir",
    ],
  },
  {
    language: "en",
    question: "I'm a caregiver and I'm running on empty",
    expected: ["MAT.11.28", "MAT.11.29", "ISA.40.29", "ISA.40.30", "ISA.40.31", "GAL.6.9", "GAL.6.2", "2CO.4.16", "2TH.3.13", "2CO.12.9", "PSA.73.26", "HEB.6.10", "PSA.68.19", "PSA.23.3", "JER.31.25", "EXO.33.14", "MRK.6.31", "PSA.55.22", "1KI.19.5", "1KI.19.7", "PHP.4.13", "PSA.46.1"],
    phrases: [
      "God gives strength to those who are tired",
      "Come and rest from your heavy burdens",
      "Do not grow tired of doing good",
      "God does not forget the love you show by serving others",
      "God's grace is enough when you are weak",
      "A worn out person was given food and rest",
    ],
  },
  {
    language: "pt",
    question: "tô esgotado de tanto trabalhar, só queria descansar",
    expected: ["MAT.11.28", "MAT.11.29", "ISA.40.29", "ISA.40.30", "ISA.40.31", "PSA.127.2", "PSA.23.2", "PSA.23.3", "JER.31.25", "EXO.33.14", "MRK.6.31", "EXO.20.9", "EXO.20.10", "PSA.62.1", "PSA.62.5", "PSA.4.8", "GEN.2.2", "GEN.2.3", "PSA.116.7", "HEB.4.9", "HEB.4.10", "EXO.34.21", "EXO.23.12", "ECC.4.6", "MRK.2.27"],
    phrases: [
      "Venha descansar de tudo o que pesa sobre você",
      "Deus renova as forças de quem está cansado",
      "Não adianta trabalhar demais, Deus dá o sono aos que ama",
      "Jesus chamou os discípulos para descansar um pouco",
      "Trabalhe seis dias e descanse no sétimo",
      "Minha alma encontra descanso em Deus",
    ],
  },
  {
    language: "en",
    question: "I keep snapping at my kids and then regret it",
    expected: ["EPH.6.4", "COL.3.21", "JAS.1.19", "JAS.1.20", "PRO.15.1", "PRO.14.29", "PRO.15.18", "PRO.16.32", "EPH.4.26", "EPH.4.29", "EPH.4.31", "PSA.103.13", "PRO.29.11", "COL.3.8", "GAL.5.22", "GAL.5.23", "1JN.1.9", "PSA.141.3", "ECC.7.9", "COL.3.12", "PRO.19.11", "LAM.3.22", "LAM.3.23"],
    phrases: [
      "Parents, do not make your children angry or discouraged",
      "Be slow to speak and slow to anger",
      "A gentle answer turns away anger",
      "God's mercy is new every morning",
      "Patience and self-control are better than strength",
      "Lord, guard my mouth and my words",
    ],
  },
  {
    language: "pt",
    question: "tenho muita raiva do meu chefe",
    expected: ["JAS.1.19", "JAS.1.20", "PRO.15.1", "PRO.14.29", "PRO.15.18", "PRO.16.32", "EPH.4.26", "EPH.4.31", "ROM.12.17", "ROM.12.18", "ROM.12.19", "ROM.12.21", "PSA.37.8", "PRO.29.11", "COL.3.8", "MAT.5.44", "ECC.7.9", "COL.3.13", "PRO.19.11", "PSA.4.4", "COL.3.23", "1PE.2.18", "LUK.6.27", "LUK.6.28", "ECC.10.4", "1PE.2.19"],
    phrases: [
      "Seja tardio para se irar e pronto para ouvir",
      "A resposta calma desvia a raiva",
      "Não se vingue, deixe a justiça com Deus",
      "Ame e ore por quem trata você mal",
      "Quem controla a raiva é melhor que um guerreiro",
      "Trabalhe para o Senhor e não para as pessoas",
    ],
  },
  {
    language: "en",
    question: "I'm not sure God is even listening to me",
    expected: ["PSA.13.1", "PSA.22.1", "PSA.22.2", "JER.29.12", "JER.33.3", "1JN.5.14", "PSA.34.17", "PSA.66.19", "PSA.145.18", "PSA.116.1", "PSA.116.2", "PSA.10.17", "MRK.9.24", "PSA.40.1", "PSA.18.6", "PSA.22.24", "PSA.34.15", "HAB.1.2", "1PE.3.12", "PSA.88.14", "PSA.65.2", "PSA.4.3", "PSA.102.17", "ISA.65.24", "MAT.7.7", "PSA.6.9", "PSA.77.9", "PSA.55.17"],
    phrases: [
      "God hears the prayers of those who call on him",
      "How long, Lord, will you hide from me",
      "The Lord is near to all who call on him",
      "When you pray to me I will listen",
      "I cried to God and he answered me",
      "Help me in my lack of faith",
    ],
  },
  {
    language: "pt",
    question: "minha fé tá fraca, faz tempo que não consigo orar",
    expected: ["MRK.9.24", "ROM.8.26", "LUK.17.5", "LUK.22.32", "ISA.42.3", "2TI.2.13", "JER.29.12", "PSA.51.12", "MAT.17.20", "JAS.4.8", "PSA.42.5", "PSA.42.11", "ROM.8.27", "LUK.18.1", "HEB.4.16", "LAM.3.22", "LAM.3.23", "MAT.14.31", "HEB.12.2", "PSA.13.1", "MAT.12.20", "ROM.10.17", "LUK.17.6", "JHN.20.27"],
    phrases: [
      "Ajude-me na minha falta de fé",
      "O Espírito ora por nós quando não sabemos o que dizer",
      "Senhor, aumente a nossa fé",
      "Aproxime-se de Deus e ele se aproximará de você",
      "Uma fé pequena como um grão de mostarda basta",
      "Deus continua fiel mesmo quando somos fracos",
    ],
  },
  {
    language: "en",
    question: "everyone around me is getting ahead and I'm jealous",
    expected: ["PSA.37.1", "PSA.37.7", "PSA.73.2", "PSA.73.3", "PRO.14.30", "GAL.6.4", "JAS.3.16", "JAS.3.14", "PHP.4.11", "PHP.4.12", "HEB.13.5", "PRO.23.17", "1CO.13.4", "GAL.5.26", "1TI.6.6", "ROM.12.15", "JHN.21.22", "ECC.4.4", "PRO.24.1", "PSA.37.16", "EXO.20.17", "1PE.2.1", "LUK.12.15", "PRO.27.4"],
    phrases: [
      "Do not envy those who prosper, wait patiently for God",
      "Being content with what you have",
      "Envy harms you but a peaceful heart gives life",
      "Test your own work and do not compare yourself with others",
      "Someone envied successful people until he understood",
      "Be happy with those who are happy",
    ],
  },
  {
    language: "pt",
    question: "fico me comparando com os outros o tempo todo",
    expected: ["GAL.6.4", "2CO.10.12", "PSA.139.14", "PHP.4.11", "JHN.21.22", "1CO.12.18", "1CO.12.17", "GAL.5.26", "1SA.16.7", "EPH.2.10", "PRO.14.30", "ROM.12.6", "1CO.12.4", "1CO.12.14", "1CO.4.7", "PSA.139.13", "1TI.6.6", "PHP.2.3", "HEB.13.5", "PSA.37.1", "GAL.1.10", "1PE.4.10", "ROM.12.3", "JHN.21.21", "1CO.12.15"],
    phrases: [
      "Cada um examine o próprio trabalho sem se comparar com o outro",
      "Deus me fez de modo maravilhoso",
      "Cada pessoa tem um dom diferente dado por Deus",
      "Deus olha o coração e não a aparência",
      "Aprendi a estar contente em qualquer situação",
      "O corpo tem muitas partes e cada uma é necessária",
    ],
  },
  {
    language: "en",
    question: "I was just diagnosed with cancer",
    expected: ["ISA.41.10", "PSA.23.4", "PSA.46.1", "ISA.43.2", "JER.17.14", "PSA.73.26", "PSA.41.3", "2CO.4.16", "PHP.4.6", "PHP.4.7", "JAS.5.14", "JAS.5.15", "PSA.103.3", "PSA.56.3", "ROM.8.38", "ROM.8.39", "PSA.34.18", "PSA.147.3", "JOS.1.9", "PSA.30.2", "PSA.6.2", "JHN.14.27", "PSA.91.15", "PSA.121.1", "PSA.121.2", "PSA.27.1", "1PE.5.7", "ROM.8.35", "JHN.16.33", "PSA.34.19"],
    phrases: [
      "God is with you in the darkest valley",
      "Heal me Lord and I will be healed",
      "God is a refuge and help in trouble",
      "My body may fail but God is my strength",
      "Nothing can separate you from the love of God",
      "Do not be afraid, God holds you up",
    ],
  },
  {
    language: "pt",
    question: "minha avó tá doente no hospital",
    expected: ["JAS.5.14", "JAS.5.15", "JAS.5.16", "PSA.41.3", "JER.17.14", "PSA.46.1", "ISA.41.10", "PSA.103.3", "PHP.4.6", "PSA.30.2", "PSA.23.4", "ISA.46.4", "PSA.107.20", "PSA.147.3", "3JN.1.2", "PSA.121.1", "PSA.121.2", "PSA.6.2", "1PE.5.7", "MRK.1.30", "MRK.1.31", "PSA.71.9", "PSA.71.18", "EXO.15.26", "JER.30.17", "PSA.107.19", "JHN.11.3", "MAT.8.14", "MAT.8.15", "2KI.20.5", "PSA.34.17"],
    phrases: [
      "O Senhor sustenta quem está doente na cama",
      "A oração feita com fé ajuda o doente",
      "Deus cura e devolve a saúde",
      "Deus carrega você até a velhice",
      "Deus é socorro na hora da angústia",
      "Leve suas preocupações a Deus porque ele cuida de vocês",
    ],
  },
];

/**
 * The themes in Spanish, in the order of THEMES and with the same expected verses. The phrases
 * were written by Claude Opus before any Spanish result was seen.
 */
const SPANISH_THEMES: { question: string; phrases: string[] }[] = [
  {
    question: "Tengo miedo de perder mi trabajo",
    phrases: [
      "No se preocupen por el día de mañana",
      "Dios suplirá todo lo que les falta",
      "Echen sobre Dios toda su ansiedad, porque él cuida de ustedes",
      "No temas, porque yo estoy contigo",
      "Nunca te dejaré ni te abandonaré",
      "Las aves no siembran y Dios las alimenta",
    ],
  },
  {
    question: "mi padre murió y lo extraño mucho",
    phrases: [
      "El Señor está cerca de los que tienen el corazón roto",
      "Dichosos los que lloran, porque serán consolados",
      "Dios secará toda lágrima y ya no habrá muerte",
      "Yo soy la resurrección y la vida",
      "Aunque pase por un valle oscuro, tú estás conmigo",
      "No se entristezcan como los que no tienen esperanza",
    ],
  },
  {
    question: "vivo ansioso y no puedo dormir",
    phrases: [
      "No se inquieten por nada, presenten todo a Dios en oración",
      "La paz de Dios guardará su corazón",
      "En paz me acuesto y me duermo",
      "Vengan a mí los que están cansados y yo les daré descanso",
      "Cuando te acuestes, tu sueño será dulce",
      "Entrega tu carga al Señor y él te sostendrá",
    ],
  },
  {
    question: "estoy muy agradecido por todo lo que tengo",
    phrases: [
      "Den gracias a Dios en todo",
      "Den gracias al Señor, porque él es bueno",
      "Alma mía, no olvides ninguno de sus beneficios",
      "Todo lo bueno que recibimos viene de Dios",
      "Entren por sus puertas con acción de gracias",
      "¿Cómo pagaré al Señor todo el bien que me ha hecho?",
    ],
  },
  {
    question: "¿cómo perdono a alguien que me lastimó?",
    phrases: [
      "Perdónense unos a otros como Dios los perdonó",
      "Si perdonan a los demás, su Padre también los perdonará",
      "¿Cuántas veces debo perdonar a mi hermano?",
      "Padre, perdónalos, porque no saben lo que hacen",
      "Sopórtense y perdonen las quejas que tengan",
      "Cuando oren, perdonen lo que tengan contra alguien",
    ],
  },
  {
    question: "hice algo terrible y me siento culpable",
    phrases: [
      "Si confesamos nuestros pecados, Dios nos perdona",
      "Ten compasión de mí, Dios, y borra mis faltas",
      "No hay condenación para los que están en Cristo",
      "Aunque sus pecados sean rojos, quedarán blancos como la nieve",
      "Alejó de nosotros nuestros pecados como el este del oeste",
      "Crea en mí, Dios, un corazón limpio",
    ],
  },
  {
    question: "me siento completamente solo",
    phrases: [
      "Mírame y ten compasión, porque estoy solo y afligido",
      "Dios da un hogar a los que están solos",
      "Nunca te dejaré ni te abandonaré",
      "Estoy con ustedes todos los días",
      "Aunque mi padre y mi madre me dejen, Dios me recibirá",
      "No los dejaré huérfanos",
    ],
  },
  {
    question: "no sé qué decisión tomar",
    phrases: [
      "Si a alguien le falta sabiduría, que la pida a Dios",
      "Confía en el Señor con todo tu corazón y no en tu propio entendimiento",
      "Yo te enseñaré el camino que debes seguir",
      "Tu palabra es una lámpara para mis pies",
      "El hombre hace planes, pero Dios dirige sus pasos",
      "Con muchos consejeros los planes salen bien",
    ],
  },
  {
    question: "estoy agotado y quiero rendirme",
    phrases: [
      "Vengan a mí los que están cansados y yo les daré descanso",
      "Dios da fuerzas al cansado",
      "Los que esperan en el Señor renovarán sus fuerzas",
      "No nos cansemos de hacer el bien",
      "Estamos presionados, pero no destruidos",
      "Mi gracia es suficiente para ti, mi poder se muestra en la debilidad",
    ],
  },
];

export const SPANISH: Case[] = SPANISH_THEMES.map(({ question, phrases }, index) => ({
  language: "es",
  question,
  phrases,
  expected: THEMES[index]?.expected ?? [],
}));
