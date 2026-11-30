import type { Localized } from "./content-types";

/**
 * Fontes à venda. Cada uma vira um bloco na página Art (filtro "Fonts") e
 * uma página própria em /art/fontes/<slug>, montada como um projeto do
 * Behance: capa, texto curto e as pranchas em sequência, sem espaço entre elas.
 *
 * O link de compra (Gumroad) e o preço ficam no CMS, aba Loja: trocam sem
 * precisar de um novo deploy. Os valores daqui são o ponto de partida.
 */

export type TypefaceImage = {
  src: string;
  width: number;
  height: number;
  alt: Localized;
};

/** Uma faixa da página: um texto opcional e uma fileira de 1 a 4 imagens. */
export type TypefaceRow = {
  title?: Localized;
  text?: Localized;
  images: TypefaceImage[];
};

export type Typeface = {
  slug: string;
  name: string;
  year: number;
  cover: TypefaceImage;
  tagline: Localized;
  intro: Localized;
  facts: { label: Localized; value: Localized }[];
  rows: TypefaceRow[];
  /** Ponto de partida do CMS. Vazio = botão "em breve". */
  buyUrl: string;
  price: string;
};

const dir = "/fontes/bad-type";

const poster = (file: string, alt: Localized): TypefaceImage => ({
  src: `${dir}/${file}.png`,
  width: 1786,
  height: 2526,
  alt,
});
const specimen = (n: number, alt: Localized): TypefaceImage => ({
  src: `${dir}/specimen-0${n}.png`,
  width: 2382,
  height: 1684,
  alt,
});
const board = (file: string, alt: Localized): TypefaceImage => ({ src: `${dir}/${file}.png`, width: 2000, height: 2400, alt });
const social = (file: string, alt: Localized): TypefaceImage => ({ src: `${dir}/${file}.png`, width: 1080, height: 1080, alt });

export const typefaces: Typeface[] = [
  {
    slug: "bad-type",
    name: "BAD Type",
    year: 2026,
    cover: {
      src: `${dir}/capa.png`,
      width: 2400,
      height: 1500,
      alt: {
        pt: "Capa da BAD Type: a palavra BAD em branco arredondado com sombra em degrau e TYPE em preto quadrado, sobre fundo laranja",
        en: "BAD Type cover: the word BAD in rounded white with a stepped shadow and TYPE in square black, on an orange background",
        fr: "Couverture de BAD Type : le mot BAD en blanc arrondi avec une ombre en escalier et TYPE en noir carré, sur fond orange",
      },
    },
    tagline: {
      pt: "Tipografia display modular, unicase, construída sobre um grid de 6×6 módulos.",
      en: "A modular, unicase display typeface built on a 6×6 module grid.",
      fr: "Une typographie display modulaire et unicase, construite sur une grille de 6×6 modules.",
    },
    intro: {
      pt: "A BAD Type nasceu de quatro pranchas desenhadas à mão: cada letra é um bitmap de 6×6 módulos. Na fonte, esse esqueleto ganhou dois eixos. O peso abre ou fecha as fendas; o roundness leva os cantos do quadrado à pílula. Mau gosto é uma ferramenta: o módulo não pede desculpas. Leia de longe, grite de perto.",
      en: "BAD Type was born from four hand-drawn boards: every letter is a 6×6 module bitmap. As a font, that skeleton gained two axes. Weight opens or closes the slits; roundness takes the corners from square to pill. Bad taste is a tool: the module doesn’t apologise. Read it from afar, shout it up close.",
      fr: "BAD Type est née de quatre planches dessinées à la main : chaque lettre est un bitmap de 6×6 modules. En devenant une fonte, ce squelette a gagné deux axes. La graisse ouvre ou ferme les fentes ; la rondeur fait passer les angles du carré à la pilule. Le mauvais goût est un outil : le module ne s’excuse pas. Lisez-la de loin, criez-la de près.",
    },
    facts: [
      {
        label: { pt: "Estilos", en: "Styles", fr: "Styles" },
        value: {
          pt: "18 (Square, Soft, Round × 6 pesos) + Outline",
          en: "18 (Square, Soft, Round × 6 weights) + Outline",
          fr: "18 (Square, Soft, Round × 6 graisses) + Outline",
        },
      },
      {
        label: { pt: "Eixos", en: "Axes", fr: "Axes" },
        value: { pt: "Peso 200–900 · Roundness 0–100", en: "Weight 200–900 · Roundness 0–100", fr: "Graisse 200–900 · Rondeur 0–100" },
      },
      {
        label: { pt: "Caracteres", en: "Characters", fr: "Caractères" },
        value: { pt: "167 glifos · 246 caracteres", en: "167 glyphs · 246 characters", fr: "167 glyphes · 246 caractères" },
      },
      {
        label: { pt: "Idiomas", en: "Languages", fr: "Langues" },
        value: {
          pt: "Português e a maioria das línguas latinas",
          en: "Portuguese and most Latin-script languages",
          fr: "Portugais et la plupart des langues latines",
        },
      },
      {
        label: { pt: "Arquivos", en: "Files", fr: "Fichiers" },
        value: {
          pt: "2 TTF variáveis, 24 TTF estáticas, WOFF e specimen em PDF",
          en: "2 variable TTFs, 24 static TTFs, WOFF and a PDF specimen",
          fr: "2 TTF variables, 24 TTF statiques, WOFF et spécimen PDF",
        },
      },
    ],
    rows: [
      {
        images: [
          specimen(1, {
            pt: "Specimen, página 1: BAD TYPE em branco e em laranja sobre preto",
            en: "Specimen, page 1: BAD TYPE in white and orange on black",
            fr: "Spécimen, page 1 : BAD TYPE en blanc et orange sur noir",
          }),
        ],
      },
      {
        title: { pt: "Do desenho à fonte", en: "From drawing to font", fr: "Du dessin à la fonte" },
        text: {
          pt: "Tudo começou em quatro pranchas no Illustrator: Outline, Square, Soft e Round. A fonte segue o desenho original módulo por módulo.",
          en: "It all started as four boards in Illustrator: Outline, Square, Soft and Round. The font follows the original drawing module by module.",
          fr: "Tout a commencé par quatre planches dans Illustrator : Outline, Square, Soft et Round. La fonte suit le dessin original module par module.",
        },
        images: [
          board("prancha-1-outline", {
            pt: "Prancha original Outline: o alfabeto desenhado em contorno sobre o grid",
            en: "Original Outline board: the alphabet drawn as outlines on the grid",
            fr: "Planche originale Outline : l’alphabet dessiné en contour sur la grille",
          }),
          board("prancha-2-square", {
            pt: "Prancha original Square: o alfabeto em blocos de cantos retos",
            en: "Original Square board: the alphabet in square-cornered blocks",
            fr: "Planche originale Square : l’alphabet en blocs à angles droits",
          }),
          board("prancha-3-soft", {
            pt: "Prancha original Soft: o alfabeto com cantos levemente arredondados",
            en: "Original Soft board: the alphabet with slightly rounded corners",
            fr: "Planche originale Soft : l’alphabet aux angles légèrement arrondis",
          }),
          board("prancha-4-round", {
            pt: "Prancha original Round: o alfabeto com cantos totalmente arredondados",
            en: "Original Round board: the alphabet with fully rounded corners",
            fr: "Planche originale Round : l’alphabet aux angles entièrement arrondis",
          }),
        ],
      },
      {
        images: [
          {
            src: `${dir}/original-x-fonte.png`,
            width: 1500,
            height: 1500,
            alt: {
              pt: "Comparação entre o desenho original e a fonte em três versões",
              en: "Comparison between the original drawing and the font in three versions",
              fr: "Comparaison entre le dessin original et la fonte en trois versions",
            },
          },
        ],
      },
      {
        title: { pt: "Construção", en: "Construction", fr: "Construction" },
        text: {
          pt: "Cada letra nasce de um bitmap de 6×6 módulos. O contorno é deslocado para dentro ou para fora (peso) e cada canto recebe um raio de até meio módulo (roundness). No raio máximo, as fendas de um módulo viram pílulas.",
          en: "Each letter starts as a 6×6 module bitmap. The outline is offset inwards or outwards (weight) and every corner gets a radius of up to half a module (roundness). At full radius, the one-module slits turn into pills.",
          fr: "Chaque lettre naît d’un bitmap de 6×6 modules. Le contour est décalé vers l’intérieur ou l’extérieur (graisse) et chaque angle reçoit un rayon allant jusqu’à un demi-module (rondeur). Au rayon maximal, les fentes d’un module deviennent des pilules.",
        },
        images: [
          specimen(2, {
            pt: "Specimen, construção: esqueleto 6×6, peso, roundness e outline da letra A",
            en: "Specimen, construction: 6×6 skeleton, weight, roundness and outline of the letter A",
            fr: "Spécimen, construction : squelette 6×6, graisse, rondeur et contour de la lettre A",
          }),
        ],
      },
      {
        title: { pt: "Dois eixos, 18 estilos", en: "Two axes, 18 styles", fr: "Deux axes, 18 styles" },
        text: {
          pt: "Uma única fonte variável cobre tudo: de Thin a Black, de Square a Round. Os 18 estilos nomeados também vêm como arquivos estáticos.",
          en: "A single variable font covers it all: Thin to Black, Square to Round. The 18 named styles also come as static files.",
          fr: "Une seule fonte variable couvre tout : de Thin à Black, de Square à Round. Les 18 styles nommés existent aussi en fichiers statiques.",
        },
        images: [
          specimen(4, {
            pt: "Specimen, os 18 estilos: Square, Soft e Round em seis pesos",
            en: "Specimen, the 18 styles: Square, Soft and Round in six weights",
            fr: "Spécimen, les 18 styles : Square, Soft et Round en six graisses",
          }),
        ],
      },
      {
        images: [
          poster("poster-03-minimal-eixos", {
            pt: "Pôster Eixos: a letra B em todas as combinações de peso e roundness",
            en: "Axes poster: the letter B in every combination of weight and roundness",
            fr: "Affiche Axes : la lettre B dans toutes les combinaisons de graisse et de rondeur",
          }),
          poster("poster-02-brutal-peso", {
            pt: "Pôster Peso: BAD repetido em faixas, do mais leve ao mais pesado",
            en: "Weight poster: BAD repeated in bands, from lightest to heaviest",
            fr: "Affiche Graisse : BAD répété en bandes, du plus léger au plus gras",
          }),
        ],
      },
      {
        title: { pt: "Outline", en: "Outline", fr: "Outline" },
        text: {
          pt: "O mesmo esqueleto desenhado como traço. Aqui o peso controla a espessura da linha, de 100 a 900.",
          en: "The same skeleton drawn as a stroke. Here weight controls the line thickness, from 100 to 900.",
          fr: "Le même squelette dessiné en trait. Ici, la graisse règle l’épaisseur de la ligne, de 100 à 900.",
        },
        images: [
          specimen(5, {
            pt: "Specimen, Outline: OLHO NEGRO em contorno, em vários pesos, sobre laranja",
            en: "Specimen, Outline: OLHO NEGRO in outline, in several weights, on orange",
            fr: "Spécimen, Outline : OLHO NEGRO en contour, en plusieurs graisses, sur orange",
          }),
        ],
      },
      {
        title: { pt: "Caracteres", en: "Character set", fr: "Jeu de caractères" },
        text: {
          pt: "Unicase: minúsculas e maiúsculas são a mesma forma. A–Z, números, pontuação, símbolos, setas e acentos para o português e a maioria das línguas latinas.",
          en: "Unicase: lowercase and uppercase share the same form. A–Z, figures, punctuation, symbols, arrows and accents for Portuguese and most Latin-script languages.",
          fr: "Unicase : minuscules et majuscules ont la même forme. A–Z, chiffres, ponctuation, symboles, flèches et accents pour le portugais et la plupart des langues latines.",
        },
        images: [
          specimen(3, {
            pt: "Specimen, conjunto de caracteres em Square Bold",
            en: "Specimen, character set in Square Bold",
            fr: "Spécimen, jeu de caractères en Square Bold",
          }),
        ],
      },
      {
        images: [
          {
            src: `${dir}/glifos-square-bold.png`,
            width: 1800,
            height: 1250,
            alt: { pt: "Todos os glifos em Square Bold", en: "Every glyph in Square Bold", fr: "Tous les glyphes en Square Bold" },
          },
          {
            src: `${dir}/glifos-round-regular.png`,
            width: 1800,
            height: 1250,
            alt: { pt: "Todos os glifos em Round Regular", en: "Every glyph in Round Regular", fr: "Tous les glyphes en Round Regular" },
          },
        ],
      },
      {
        images: [
          specimen(6, {
            pt: "Specimen, texto em português de 84 a 12 pontos",
            en: "Specimen, Portuguese text from 84 down to 12 points",
            fr: "Spécimen, texte en portugais de 84 à 12 points",
          }),
        ],
      },
      {
        title: { pt: "Aplicações", en: "In use", fr: "En situation" },
        text: {
          pt: "Sete pôsteres A2 e três posts, entre o minimal e o brutal.",
          en: "Seven A2 posters and three social posts, somewhere between minimal and brutal.",
          fr: "Sept affiches A2 et trois posts, entre le minimal et le brutal.",
        },
        images: [
          poster("poster-01-minimal-bad", {
            pt: "Pôster BAD TYPE em preto sobre papel claro",
            en: "BAD TYPE poster in black on light paper",
            fr: "Affiche BAD TYPE en noir sur papier clair",
          }),
          poster("poster-04-brutal-outline", {
            pt: "Pôster Outline: OLHO NEGRO em branco com sombra de contornos, sobre laranja",
            en: "Outline poster: OLHO NEGRO in white with an outline shadow, on orange",
            fr: "Affiche Outline : OLHO NEGRO en blanc avec une ombre de contours, sur orange",
          }),
        ],
      },
      {
        images: [
          poster("poster-05-brutal-evento", {
            pt: "Pôster de evento: Audiovisual ao vivo, sábado 12.12.2026, 22h às 5h, São Paulo",
            en: "Event poster: live audiovisual, Saturday 12.12.2026, 10pm to 5am, São Paulo",
            fr: "Affiche d’événement : audiovisuel en direct, samedi 12.12.2026, 22 h à 5 h, São Paulo",
          }),
          poster("poster-06-minimal-nao", {
            pt: "Pôster NÃO em preto, arredondado, sobre papel claro",
            en: "NÃO (No) poster in rounded black on light paper",
            fr: "Affiche NÃO (Non) en noir arrondi sur papier clair",
          }),
          poster("poster-07-brutal-manifesto", {
            pt: "Pôster Manifesto: o texto “Mau gosto é uma ferramenta” em branco sobre preto",
            en: "Manifesto poster: the text “Bad taste is a tool” in white on black",
            fr: "Affiche Manifeste : le texte « Le mauvais goût est un outil » en blanc sur noir",
          }),
        ],
      },
      {
        images: [
          social("social-01-b", {
            pt: "Post: a letra B arredondada em preto sobre laranja",
            en: "Post: the rounded letter B in black on orange",
            fr: "Post : la lettre B arrondie en noir sur orange",
          }),
          social("social-02-pesos", {
            pt: "Post: ABCDEFG repetido em todos os pesos",
            en: "Post: ABCDEFG repeated in every weight",
            fr: "Post : ABCDEFG répété dans toutes les graisses",
          }),
          social("social-03-acentos", {
            pt: "Post: letras acentuadas em laranja e branco sobre preto",
            en: "Post: accented letters in orange and white on black",
            fr: "Post : lettres accentuées en orange et blanc sur noir",
          }),
        ],
      },
      {
        title: { pt: "Arquivos e uso", en: "Files and use", fr: "Fichiers et usage" },
        text: {
          pt: "No pacote: as duas fontes variáveis, as 24 estáticas, as versões WOFF para web e o specimen em PDF.",
          en: "In the package: both variable fonts, the 24 static fonts, WOFF versions for the web and the PDF specimen.",
          fr: "Dans le pack : les deux fontes variables, les 24 statiques, les versions WOFF pour le web et le spécimen PDF.",
        },
        images: [
          specimen(7, {
            pt: "Specimen, arquivos e uso: lista de fontes, métricas, idiomas e autoria",
            en: "Specimen, files and use: font list, metrics, languages and credits",
            fr: "Spécimen, fichiers et usage : liste des fontes, métriques, langues et crédits",
          }),
        ],
      },
    ],
    buyUrl: "https://olhonegro.gumroad.com/l/badtype",
    price: "US$ 25",
  },
];

export function getTypeface(slug: string): Typeface | undefined {
  return typefaces.find((typeface) => typeface.slug === slug);
}
