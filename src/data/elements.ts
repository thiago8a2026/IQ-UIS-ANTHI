import type { ChemicalElement, ElementCategory, MatterState } from '../types';

export const CATEGORY_LABELS: Record<ElementCategory, string> = {
  'metal-alcalino': 'Metal alcalino',
  'metal-alcalinoterreo': 'Alcalinotérreo',
  'metal-transicion': 'Metal de transición',
  'metal-postransicion': 'Metal postransición',
  'metaloide': 'Semiconductor / Metaloide',
  'no-metal': 'No metal',
  'halogeno': 'Halógeno',
  'gas-noble': 'Gas noble',
  'lantanido': 'Lantánido',
  'actinido': 'Actínido',
};

/**
 * Compact tuple representation expanded into full ChemicalElement records:
 * [z, symbol, name, mass, gridRow, gridCol, category, isChemEngKey, electronConfig, en, oxStates, meltK, boilK, density, subjects, usesSummary]
 */
type ElementTuple = [
  number,
  string,
  string,
  number,
  number,
  number,
  ElementCategory,
  boolean,
  string,
  number | null,
  string,
  number | null,
  number | null,
  string,
  string[],
  string,
];

const RAW_ELEMENTS: ElementTuple[] = [
  [1, 'H', 'Hidrógeno', 1.008, 1, 1, 'no-metal', true, '1s¹', 2.2, '-1, +1', 14.01, 20.28, '0.0899 g/L', ['Química Básica', 'Balance de Materia y Energía', 'Termodinámica I', 'Ingeniería de las Reacciones I'], 'Combustible limpio, hidrotratamiento, síntesis de amoníaco (Haber-Bosch) e hidrogenación de aceites.'],
  [2, 'He', 'Helio', 4.0026, 1, 18, 'gas-noble', false, '1s²', null, '0', 0.95, 4.22, '0.1786 g/L', ['Química Básica', 'Análisis Instrumental', 'Termodinámica I'], 'Gas portador en cromatografía de gases (GC) y criogenia industrial.'],

  [3, 'Li', 'Litio', 6.94, 2, 1, 'metal-alcalino', false, '[He] 2s¹', 0.98, '+1', 453.65, 1603, '0.534 g/cm³', ['Química Inorgánica', 'Ciencia de los Materiales', 'Operaciones de Separación'], 'Baterías de ion-litio, grasas lubricantes y síntesis organometálica.'],
  [4, 'Be', 'Berilio', 9.0122, 2, 2, 'metal-alcalinoterreo', false, '[He] 2s²', 1.57, '+2', 1560, 2742, '1.85 g/cm³', ['Química Inorgánica', 'Ciencia de los Materiales'], 'Aleaciones ligeras de alta rigidez y moderador en reactores nucleares.'],
  [5, 'B', 'Boro', 10.81, 2, 13, 'metaloide', false, '[He] 2s² 2p¹', 2.04, '+3', 2349, 4200, '2.34 g/cm³', ['Química Inorgánica', 'Química Orgánica I', 'Ciencia de los Materiales'], 'Vidrio borosilicato de laboratorio (Pyrex), dopante tipo p y reactivos de hidroboración.'],
  [6, 'C', 'Carbono', 12.011, 2, 14, 'no-metal', true, '[He] 2s² 2p²', 2.55, '-4, +2, +4', 3823, 4098, '2.267 g/cm³', ['Química Orgánica I', 'Química Orgánica II', 'Balance de Materia y Energía', 'Ingeniería de Petróleos y Gas'], 'Columna vertebral de petroquímica, polímeros, combustión, carbón activado y aceros.'],
  [7, 'N', 'Nitrógeno', 14.007, 2, 15, 'no-metal', true, '[He] 2s² 2p³', 3.04, '-3, +3, +5', 63.15, 77.36, '1.251 g/L', ['Balance de Materia y Energía', 'Ingeniería de las Reacciones I', 'Transferencia de Masa I', 'Seguridad Industrial y Riesgos'], 'Inertización de tanques, producción de amoníaco, fertilizantes y aire en procesos de combustión.'],
  [8, 'O', 'Oxígeno', 15.999, 2, 16, 'no-metal', true, '[He] 2s² 2p⁴', 3.44, '-2', 54.36, 90.2, '1.429 g/L', ['Balance de Materia y Energía', 'Termodinámica I', 'Ingeniería Bioquímica', 'Gestión Ambiental Industrial'], 'Oxidante en combustión, transferencia de oxígeno en biorreactores (kLa) y tratamiento de aguas (DQO/DBO).'],
  [9, 'F', 'Flúor', 18.998, 2, 17, 'halogeno', false, '[He] 2s² 2p⁵', 3.98, '-1', 53.53, 85.03, '1.696 g/L', ['Química Inorgánica', 'Química Orgánica I', 'Seguridad Industrial y Riesgos'], 'Fluoropolímeros (PTFE/Teflón), refrigerantes y química de alta electronegatividad.'],
  [10, 'Ne', 'Neón', 20.18, 2, 18, 'gas-noble', false, '[He] 2s² 2p⁶', null, '0', 24.56, 27.07, '0.9002 g/L', ['Química Básica', 'Termodinámica I'], 'Gas noble de referencia en comportamiento ideal y refrigeración criogénica.'],

  [11, 'Na', 'Sodio', 22.99, 3, 1, 'metal-alcalino', true, '[Ne] 3s¹', 0.93, '+1', 370.95, 1156, '0.971 g/cm³', ['Química Analítica', 'Operaciones de Separación', 'Transferencia de Calor', 'Ingeniería Bioquímica'], 'Soda cáustica (NaOH), neutralización, ablandamiento de agua y sales electrolíticas.'],
  [12, 'Mg', 'Magnesio', 24.305, 3, 2, 'metal-alcalinoterreo', true, '[Ne] 3s²', 1.31, '+2', 923, 1363, '1.738 g/cm³', ['Química Analítica', 'Química Orgánica II', 'Gestión Ambiental Industrial'], 'Dureza del agua (Mg²⁺), reactivos de Grignard y ánodos de sacrificio contra corrosión.'],
  [13, 'Al', 'Aluminio', 26.982, 3, 13, 'metal-postransicion', true, '[Ne] 3s² 3p¹', 1.61, '+3', 933.47, 2792, '2.70 g/cm³', ['Transferencia de Calor', 'Ciencia de los Materiales', 'Operaciones de Separación', 'Gestión Ambiental Industrial'], 'Intercambiadores de calor, floculantes (Al₂(SO₄)₃), zeolitas y soportes catalíticos (Al₂O₃).'],
  [14, 'Si', 'Silicio', 28.085, 3, 14, 'metaloide', true, '[Ne] 3s² 3p²', 1.9, '-4, +4', 1687, 3538, '2.329 g/cm³', ['Ciencia de los Materiales', 'Transferencia de Masa I', 'Ingeniería de las Reacciones II', 'Dinámica y Control de Procesos'], 'Sílice (SiO₂), zeolitas, tamices moleculares en adsorción, siliconas y sensores electrónicos.'],
  [15, 'P', 'Fósforo', 30.974, 3, 15, 'no-metal', true, '[Ne] 3s² 3p³', 2.19, '-3, +3, +5', 317.3, 553.7, '1.82 g/cm³', ['Biología para Ingenieros', 'Química Orgánica II', 'Ingeniería Bioquímica', 'Gestión Ambiental Industrial'], 'Ácido fosfórico, fertilizantes NPK, nutrientes en biorreactores y control de eutrofización.'],
  [16, 'S', 'Azufre', 32.06, 3, 16, 'no-metal', true, '[Ne] 3s² 3p⁴', 2.58, '-2, +4, +6', 388.36, 717.8, '2.07 g/cm³', ['Ingeniería de Petróleos y Gas', 'Balance de Materia y Energía', 'Gestión Ambiental Industrial', 'Ingeniería de las Reacciones I'], 'Producción de H₂SO₄, desulfuración de crudos/gas natural (H₂S, proceso Claus) y vulcanización.'],
  [17, 'Cl', 'Cloro', 35.45, 3, 17, 'halogeno', true, '[Ne] 3s² 3p⁵', 3.16, '-1, +1, +5, +7', 171.6, 239.11, '3.2 g/L', ['Química Analítica', 'Química Orgánica I', 'Gestión Ambiental Industrial', 'Seguridad Industrial y Riesgos'], 'Desinfección de agua potable, PVC, ácido clorhídrico y agentes oxidantes industriales.'],
  [18, 'Ar', 'Argón', 39.948, 3, 18, 'gas-noble', false, '[Ne] 3s² 3p⁶', null, '0', 83.8, 87.3, '1.784 g/L', ['Análisis Instrumental', 'Ciencia de los Materiales', 'Laboratorio de Reacciones y Control'], 'Atmósfera inerte en soldadura, plasma ICP-OES y protección de catalizadores sensibles.'],

  [19, 'K', 'Potasio', 39.098, 4, 1, 'metal-alcalino', true, '[Ar] 4s¹', 0.82, '+1', 336.53, 1032, '0.862 g/cm³', ['Química Analítica', 'Ingeniería Bioquímica', 'Gestión Ambiental Industrial'], 'KOH en transesterificación de biodiésel, fertilizantes y soluciones reguladoras (buffers).'],
  [20, 'Ca', 'Calcio', 40.078, 4, 2, 'metal-alcalinoterreo', true, '[Ar] 4s²', 1.0, '+2', 1115, 1757, '1.55 g/cm³', ['Química Analítica', 'Gestión Ambiental Industrial', 'Operaciones de Separación'], 'Caliza/cal viva (CaO/Ca(OH)₂) en neutralización, desulfuración de gases y dureza de aguas.'],
  [21, 'Sc', 'Escandio', 44.956, 4, 3, 'metal-transicion', false, '[Ar] 3d¹ 4s²', 1.36, '+3', 1814, 3109, '2.985 g/cm³', ['Química Inorgánica', 'Ciencia de los Materiales'], 'Aleaciones aeroespaciales de aluminio y pilas de combustible de óxido sólido.'],
  [22, 'Ti', 'Titanio', 47.867, 4, 4, 'metal-transicion', true, '[Ar] 3d² 4s²', 1.54, '+2, +3, +4', 1941, 3560, '4.506 g/cm³', ['Ciencia de los Materiales', 'Transferencia de Calor', 'Gestión Ambiental Industrial'], 'TiO₂ como fotocatalizador y pigmento; equipos resistentes a cloruros e intercambiadores.'],
  [23, 'V', 'Vanadio', 50.942, 4, 5, 'metal-transicion', false, '[Ar] 3d³ 4s²', 1.63, '+2, +3, +4, +5', 2183, 3680, '6.11 g/cm³', ['Ingeniería de las Reacciones I', 'Química Inorgánica'], 'Catalizador V₂O₅ en oxidación de SO₂ a SO₃ y baterías de flujo redox.'],
  [24, 'Cr', 'Cromo', 51.996, 4, 6, 'metal-transicion', true, '[Ar] 3d⁵ 4s¹', 1.66, '+2, +3, +6', 2180, 2944, '7.19 g/cm³', ['Ciencia de los Materiales', 'Gestión Ambiental Industrial', 'Química Analítica'], 'Elemento esencial de aceros inoxidables (pasivación) y control estricto de Cr(VI) en vertimientos.'],
  [25, 'Mn', 'Manganeso', 54.938, 4, 7, 'metal-transicion', true, '[Ar] 3d⁵ 4s²', 1.55, '+2, +4, +7', 1519, 2334, '7.21 g/cm³', ['Química Analítica', 'Ciencia de los Materiales', 'Gestión Ambiental Industrial'], 'Titulaciones redox con KMnO₄, aceros resistentes al desgaste y remoción en agua potable.'],
  [26, 'Fe', 'Hierro', 55.845, 4, 8, 'metal-transicion', true, '[Ar] 3d⁶ 4s²', 1.83, '+2, +3', 1811, 3134, '7.874 g/cm³', ['Ciencia de los Materiales', 'Ingeniería de las Reacciones I', 'Diseño de Procesos Químicos', 'Gestión Ambiental Industrial'], 'Acero en tuberías y reactores, catalizador en Haber-Bosch/Fischer-Tropsch y coagulantes (FeCl₃).'],
  [27, 'Co', 'Cobalto', 58.933, 4, 9, 'metal-transicion', true, '[Ar] 3d⁷ 4s²', 1.88, '+2, +3', 1768, 3200, '8.90 g/cm³', ['Ingeniería de Petróleos y Gas', 'Ingeniería de las Reacciones II', 'Química Inorgánica'], 'Catalizadores Co-Mo para hidrodesulfuración (HDS), Fischer-Tropsch y baterías.'],
  [28, 'Ni', 'Níquel', 58.693, 4, 10, 'metal-transicion', true, '[Ar] 3d⁸ 4s²', 1.91, '+2', 1728, 3186, '8.908 g/cm³', ['Ingeniería de las Reacciones I', 'Ciencia de los Materiales', 'Ingeniería de Petróleos y Gas'], 'Catalizador clave en reformado con vapor, hidrogenación y aleaciones anticorrosivas (Inconel).'],
  [29, 'Cu', 'Cobre', 63.546, 4, 11, 'metal-transicion', true, '[Ar] 3d¹⁰ 4s¹', 1.9, '+1, +2', 1357.77, 2835, '8.96 g/cm³', ['Transferencia de Calor', 'Ciencia de los Materiales', 'Química Analítica', 'Física II'], 'Alta conductividad térmica en condensadores/intercambiadores, catálisis y síntesis de metanol.'],
  [30, 'Zn', 'Zinc', 65.38, 4, 12, 'metal-transicion', true, '[Ar] 3d¹⁰ 4s²', 1.65, '+2', 692.68, 1180, '7.14 g/cm³', ['Ciencia de los Materiales', 'Ingeniería de las Reacciones I', 'Química Analítica'], 'Galvanizado protector contra corrosión, absorbentes de H₂S (ZnO) y síntesis de metanol.'],
  [31, 'Ga', 'Galio', 69.723, 4, 13, 'metal-postransicion', false, '[Ar] 3d¹⁰ 4s² 4p¹', 1.81, '+3', 302.91, 2477, '5.91 g/cm³', ['Ciencia de los Materiales'], 'Líquido cerca de la temperatura ambiente; semiconductores GaN/GaAs y termometría.'],
  [32, 'Ge', 'Germanio', 72.63, 4, 14, 'metaloide', false, '[Ar] 3d¹⁰ 4s² 4p²', 2.01, '+2, +4', 1211.4, 3106, '5.323 g/cm³', ['Ciencia de los Materiales', 'Análisis Instrumental'], 'Óptica infrarroja (ventanas ATR en FTIR) y semiconductores especializados.'],
  [33, 'As', 'Arsénico', 74.922, 4, 15, 'metaloide', false, '[Ar] 3d¹⁰ 4s² 4p³', 2.18, '-3, +3, +5', 1090, 887, '5.727 g/cm³', ['Gestión Ambiental Industrial', 'Seguridad Industrial y Riesgos'], 'Contaminante tóxico prioritario en aguas subterráneas y veneno de catalizadores metálicos.'],
  [34, 'Se', 'Selenio', 78.971, 4, 16, 'no-metal', false, '[Ar] 3d¹⁰ 4s² 4p⁴', 2.55, '-2, +4, +6', 494, 958, '4.81 g/cm³', ['Química Inorgánica', 'Ciencia de los Materiales'], 'Fotoconductores, pigmentos de vidrio y micronutriente biológico.'],
  [35, 'Br', 'Bromo', 79.904, 4, 17, 'halogeno', false, '[Ar] 3d¹⁰ 4s² 4p⁵', 2.96, '-1, +1, +5', 265.8, 332.0, '3.1028 g/cm³', ['Química Orgánica I', 'Seguridad Industrial y Riesgos'], 'Uno de los dos elementos líquidos a 298 K; retardantes de llama y bromación orgánica.'],
  [36, 'Kr', 'Kriptón', 83.798, 4, 18, 'gas-noble', false, '[Ar] 3d¹⁰ 4s² 4p⁶', 3.0, '0, +2', 115.79, 119.93, '3.749 g/L', ['Termodinámica I', 'Química Física'], 'Adsorción física (BET) para áreas superficiales muy bajas y lámparas especiales.'],

  [37, 'Rb', 'Rubidio', 85.468, 5, 1, 'metal-alcalino', false, '[Kr] 5s¹', 0.82, '+1', 312.46, 961, '1.532 g/cm³', ['Química Inorgánica'], 'Investigación en óptica cuántica y relojes atómicos.'],
  [38, 'Sr', 'Estroncio', 87.62, 5, 2, 'metal-alcalinoterreo', false, '[Kr] 5s²', 0.95, '+2', 1050, 1655, '2.64 g/cm³', ['Química Inorgánica', 'Análisis Instrumental'], 'Pirotecnia, vidrios especiales y espectroscopía de emisión de llama.'],
  [39, 'Y', 'Itrio', 88.906, 5, 3, 'metal-transicion', false, '[Kr] 4d¹ 5s²', 1.22, '+3', 1799, 3609, '4.472 g/cm³', ['Ciencia de los Materiales'], 'Circonia estabilizada con itrio (YSZ) para sensores de oxígeno a alta temperatura.'],
  [40, 'Zr', 'Circonio', 91.224, 5, 4, 'metal-transicion', false, '[Kr] 4d² 5s²', 1.33, '+4', 2128, 4682, '6.52 g/cm³', ['Ciencia de los Materiales', 'Ingeniería de las Reacciones II'], 'Soportes ZrO₂ sulfatados, recubrimientos cerámicos y reactores frente a ácidos fuertes.'],
  [41, 'Nb', 'Niobio', 92.906, 5, 5, 'metal-transicion', false, '[Kr] 4d⁴ 5s¹', 1.6, '+3, +5', 2750, 5017, '8.57 g/cm³', ['Ciencia de los Materiales'], 'Superaleaciones para turbinas, aceros microaleados y superconductores.'],
  [42, 'Mo', 'Molibdeno', 95.95, 5, 6, 'metal-transicion', false, '[Kr] 4d⁵ 5s¹', 2.16, '+4, +6', 2896, 4912, '10.28 g/cm³', ['Ingeniería de Petróleos y Gas', 'Ciencia de los Materiales'], 'Catalizadores Ni-Mo / Co-Mo de hidroprocesamiento en refinerías y aceros 316.'],
  [43, 'Tc', 'Tecnecio', 98, 5, 7, 'metal-transicion', false, '[Kr] 4d⁵ 5s²', 1.9, '+4, +7', 2430, 4538, '11 g/cm³', ['Química Inorgánica'], 'Radioisótopo artificial empleado en medicina nuclear (Tc-99m).'],
  [44, 'Ru', 'Rutenio', 101.07, 5, 8, 'metal-transicion', false, '[Kr] 4d⁷ 5s¹', 2.2, '+3, +4, +8', 2607, 4423, '12.45 g/cm³', ['Ingeniería de las Reacciones II', 'Química Inorgánica'], 'Metátesis de olefinas (Grubbs), electrocatálisis y síntesis avanzada de amoníaco.'],
  [45, 'Rh', 'Rodio', 102.91, 5, 9, 'metal-transicion', false, '[Kr] 4d⁸ 5s¹', 2.28, '+3', 2237, 3968, '12.41 g/cm³', ['Ingeniería de las Reacciones II', 'Gestión Ambiental Industrial'], 'Convertidores catalíticos automotrices (reducción de NOx) e hidroformilación.'],
  [46, 'Pd', 'Paladio', 106.42, 5, 10, 'metal-transicion', true, '[Kr] 4d¹⁰', 2.2, '+2, +4', 1828.05, 3236, '12.023 g/cm³', ['Ingeniería de las Reacciones I', 'Química Orgánica II', 'Operaciones de Separación'], 'Membranas selectivas para H₂, catálisis de acoplamiento cruzado (Suzuki) e hidrogenación.'],
  [47, 'Ag', 'Plata', 107.87, 5, 11, 'metal-transicion', true, '[Kr] 4d¹⁰ 5s¹', 1.93, '+1', 1234.93, 2435, '10.49 g/cm³', ['Química Analítica', 'Ingeniería de las Reacciones I', 'Ciencia de los Materiales'], 'Valoración argentométrica (Mohr), catalizador de oxidación de etileno y electrodos Ag/AgCl.'],
  [48, 'Cd', 'Cadmio', 112.41, 5, 12, 'metal-transicion', false, '[Kr] 4d¹⁰ 5s²', 1.69, '+2', 594.22, 1040, '8.65 g/cm³', ['Gestión Ambiental Industrial', 'Análisis Instrumental'], 'Metal pesado regulado en aguas residuales y puntos cuánticos (CdSe).'],
  [49, 'In', 'Indio', 114.82, 5, 13, 'metal-postransicion', false, '[Kr] 4d¹⁰ 5s² 5p¹', 1.78, '+3', 429.75, 2345, '7.31 g/cm³', ['Ciencia de los Materiales'], 'Óxido de indio y estaño (ITO) para pantallas y celdas fotovoltaicas.'],
  [50, 'Sn', 'Estaño', 118.71, 5, 14, 'metal-postransicion', false, '[Kr] 4d¹⁰ 5s² 5p²', 1.96, '+2, +4', 505.08, 2875, '7.265 g/cm³', ['Ciencia de los Materiales', 'Química Inorgánica'], 'Soldaduras sin plomo, hojalata alimentaria y estabilizantes de PVC.'],
  [51, 'Sb', 'Antimonio', 121.76, 5, 15, 'metaloide', false, '[Kr] 4d¹⁰ 5s² 5p³', 2.05, '-3, +3, +5', 903.78, 1860, '6.697 g/cm³', ['Ciencia de los Materiales'], 'Retardantes de llama (Sb₂O₃) y catalizador en síntesis de PET.'],
  [52, 'Te', 'Telurio', 127.6, 5, 16, 'metaloide', false, '[Kr] 4d¹⁰ 5s² 5p⁴', 2.1, '-2, +4, +6', 722.66, 1261, '6.24 g/cm³', ['Ciencia de los Materiales'], 'Paneles solares de película delgada (CdTe) y aleaciones termoeléctricas.'],
  [53, 'I', 'Yodo', 126.9, 5, 17, 'halogeno', false, '[Kr] 4d¹⁰ 5s² 5p⁵', 2.66, '-1, +1, +5, +7', 386.85, 457.4, '4.933 g/cm³', ['Química Analítica', 'Química Orgánica I'], 'Yodometría, índice de yodo en aceites/grasas y sublimación clásica de laboratorio.'],
  [54, 'Xe', 'Xenón', 131.29, 5, 18, 'gas-noble', false, '[Kr] 4d¹⁰ 5s² 5p⁶', 2.6, '0, +2, +4, +6', 161.4, 165.03, '5.894 g/L', ['Análisis Instrumental', 'Termodinámica I'], 'Lámparas de descarga en espectrofotometría UV-Vis y anestésicos/propulsión iónica.'],

  [55, 'Cs', 'Cesio', 132.91, 6, 1, 'metal-alcalino', false, '[Xe] 6s¹', 0.79, '+1', 301.59, 944, '1.93 g/cm³', ['Química Inorgánica'], 'Promotor en catalizadores industriales y fluidos de perforación de alta densidad.'],
  [56, 'Ba', 'Bario', 137.33, 6, 2, 'metal-alcalinoterreo', false, '[Xe] 6s²', 0.89, '+2', 1000, 2170, '3.51 g/cm³', ['Ingeniería de Petróleos y Gas', 'Química Analítica'], 'Barita (BaSO₄) para densificar lodos de perforación y gravimetría de sulfatos.'],
  // Lantánidos (Row 9, Col 4-18)
  [57, 'La', 'Lantano', 138.91, 9, 4, 'lantanido', false, '[Xe] 5d¹ 6s²', 1.1, '+3', 1193, 3737, '6.162 g/cm³', ['Ingeniería de Petróleos y Gas', 'Ingeniería de las Reacciones II'], 'Intercambio en zeolitas de craqueo catalítico fluido (FCC) para mejorar estabilidad térmica.'],
  [58, 'Ce', 'Cerio', 140.12, 9, 5, 'lantanido', false, '[Xe] 4f¹ 5d¹ 6s²', 1.12, '+3, +4', 1068, 3716, '6.77 g/cm³', ['Ingeniería de las Reacciones II', 'Química Analítica'], 'CeO₂ almacena oxígeno en catálisis ambiental y ceriometría en laboratorio.'],
  [59, 'Pr', 'Praseodimio', 140.91, 9, 6, 'lantanido', false, '[Xe] 4f³ 6s²', 1.13, '+3', 1208, 3793, '6.77 g/cm³', ['Ciencia de los Materiales'], 'Imanes permanentes de alta temperatura y vidrios de protección óptica.'],
  [60, 'Nd', 'Neodimio', 144.24, 9, 7, 'lantanido', false, '[Xe] 4f⁴ 6s²', 1.14, '+3', 1297, 3347, '7.01 g/cm³', ['Ciencia de los Materiales', 'Física II'], 'Imanes NdFeB para motores eléctricos, generadores eólicos y agitadores magnéticos.'],
  [61, 'Pm', 'Prometio', 145, 9, 8, 'lantanido', false, '[Xe] 4f⁵ 6s²', 1.13, '+3', 1315, 3273, '7.26 g/cm³', ['Química Inorgánica'], 'Único lantánido radiactivo sin isótopos estables.'],
  [62, 'Sm', 'Samario', 150.36, 9, 9, 'lantanido', false, '[Xe] 4f⁶ 6s²', 1.17, '+2, +3', 1345, 2067, '7.52 g/cm³', ['Ciencia de los Materiales'], 'Imanes Sm-Co estables térmicamente y reactivos de reducción orgánica.'],
  [63, 'Eu', 'Europio', 151.96, 9, 10, 'lantanido', false, '[Xe] 4f⁷ 6s²', 1.2, '+2, +3', 1099, 1802, '5.244 g/cm³', ['Análisis Instrumental', 'Ciencia de los Materiales'], 'Sondas fluorescentes y fósforos rojos para óptica y análisis.'],
  [64, 'Gd', 'Gadolinio', 157.25, 9, 11, 'lantanido', false, '[Xe] 4f⁷ 5d¹ 6s²', 1.2, '+3', 1585, 3546, '7.90 g/cm³', ['Química Inorgánica', 'Ciencia de los Materiales'], 'Agentes de contraste en resonancia magnética y materiales magnetocalóricos.'],
  [65, 'Tb', 'Terbio', 158.93, 9, 12, 'lantanido', false, '[Xe] 4f⁹ 6s²', 1.2, '+3', 1629, 3503, '8.23 g/cm³', ['Ciencia de los Materiales'], 'Aleaciones magnetostrictivas y fósforos verdes en iluminación.'],
  [66, 'Dy', 'Disprosio', 162.5, 9, 13, 'lantanido', false, '[Xe] 4f¹⁰ 6s²', 1.22, '+3', 1680, 2840, '8.54 g/cm³', ['Ciencia de los Materiales'], 'Mejora resistencia térmica de imanes de neodimio en turbinas y motores.'],
  [67, 'Ho', 'Holmio', 164.93, 9, 14, 'lantanido', false, '[Xe] 4f¹¹ 6s²', 1.23, '+3', 1734, 2993, '8.79 g/cm³', ['Análisis Instrumental'], 'Estándar de calibración de longitud de onda en espectrofotómetros UV-Vis.'],
  [68, 'Er', 'Erbio', 167.26, 9, 15, 'lantanido', false, '[Xe] 4f¹² 6s²', 1.24, '+3', 1802, 3141, '9.066 g/cm³', ['Ciencia de los Materiales'], 'Amplificadores ópticos de fibra (EDFA) y láseres industriales.'],
  [69, 'Tm', 'Tulio', 168.93, 9, 16, 'lantanido', false, '[Xe] 4f¹³ 6s²', 1.25, '+3', 1818, 2223, '9.32 g/cm³', ['Química Inorgánica'], 'Láseres médicos y fuentes portátiles de rayos X.'],
  [70, 'Yb', 'Iterbio', 173.05, 9, 17, 'lantanido', false, '[Xe] 4f¹⁴ 6s²', 1.1, '+2, +3', 1097, 1469, '6.90 g/cm³', ['Ciencia de los Materiales'], 'Láseres de fibra industrial y mejora de aceros inoxidables.'],
  [71, 'Lu', 'Lutecio', 174.97, 9, 18, 'lantanido', false, '[Xe] 4f¹⁴ 5d¹ 6s²', 1.27, '+3', 1925, 3675, '9.841 g/cm³', ['Ingeniería de Petróleos y Gas'], 'Catalizadores selectivos de polimerización y craqueo en investigación.'],

  [72, 'Hf', 'Hafnio', 178.49, 6, 4, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d² 6s²', 1.3, '+4', 2506, 4876, '13.31 g/cm³', ['Ciencia de los Materiales'], 'Cerámicas ultra-refractarias y dieléctricos de microelectrónica.'],
  [73, 'Ta', 'Tantalio', 180.95, 6, 5, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d³ 6s²', 1.5, '+5', 3290, 5731, '16.69 g/cm³', ['Ciencia de los Materiales', 'Diseño de Procesos Químicos'], 'Excelente resistencia a ácidos concentrados (HCl, H₂SO₄) en válvulas y condensadores.'],
  [74, 'W', 'Wolframio', 183.84, 6, 6, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d⁴ 6s²', 2.36, '+4, +6', 3695, 5828, '19.25 g/cm³', ['Ciencia de los Materiales', 'Física III'], 'Mayor punto de fusión de los metales; filamentos, carburos y catalizadores SCR (DeNOx).'],
  [75, 'Re', 'Renio', 186.21, 6, 7, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d⁵ 6s²', 1.9, '+4, +7', 3459, 5869, '21.02 g/cm³', ['Ingeniería de Petróleos y Gas', 'Ingeniería de las Reacciones II'], 'Catalizadores bimetálicos Pt-Re de reformado catalítico para elevar octanaje.'],
  [76, 'Os', 'Osmio', 190.23, 6, 8, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d⁶ 6s²', 2.2, '+4, +8', 3306, 5285, '22.59 g/cm³', ['Química Orgánica II'], 'Metal más denso conocido; OsO₄ en dihidroxilación orgánica controlada.'],
  [77, 'Ir', 'Iridio', 192.22, 6, 9, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d⁷ 6s²', 2.2, '+3, +4', 2719, 4701, '22.56 g/cm³', ['Ciencia de los Materiales', 'Ingeniería de las Reacciones II'], 'Electrodos para electrólisis de agua (PEM) y crisoles de alta temperatura.'],
  [78, 'Pt', 'Platino', 195.08, 6, 10, 'metal-transicion', true, '[Xe] 4f¹⁴ 5d⁹ 6s¹', 2.28, '+2, +4', 2041.4, 4098, '21.45 g/cm³', ['Ingeniería de las Reacciones I', 'Ingeniería de las Reacciones II', 'Análisis Instrumental', 'Ingeniería de Petróleos y Gas'], 'Catalizador estándar en reformado de nafta, oxidación de NH₃, celdas de combustible y termorresistencias Pt100.'],
  [79, 'Au', 'Oro', 196.97, 6, 11, 'metal-transicion', true, '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', 2.54, '+1, +3', 1337.33, 3129, '19.30 g/cm³', ['Ciencia de los Materiales', 'Análisis Instrumental', 'Química Inorgánica'], 'Nanopartículas en biosensores, oxidación selectiva de CO y recubrimientos inertes.'],
  [80, 'Hg', 'Mercurio', 200.59, 6, 12, 'metal-transicion', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s²', 2.0, '+1, +2', 234.32, 629.88, '13.534 g/cm³', ['Gestión Ambiental Industrial', 'Seguridad Industrial y Riesgos', 'Termodinámica I'], 'Metal líquido a 298 K; referencia histórica de presión (mmHg) y contaminante sujeto a control estricto.'],
  [81, 'Tl', 'Talio', 204.38, 6, 13, 'metal-postransicion', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', 1.62, '+1, +3', 577, 1746, '11.85 g/cm³', ['Seguridad Industrial y Riesgos'], 'Elemento altamente tóxico usado solo en cristales ópticos IR especializados.'],
  [82, 'Pb', 'Plomo', 207.2, 6, 14, 'metal-postransicion', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', 2.33, '+2, +4', 600.61, 2022, '11.34 g/cm³', ['Gestión Ambiental Industrial', 'Seguridad Industrial y Riesgos'], 'Baterías plomo-ácido y blindaje de radiación; monitoreado en aguas residuales.'],
  [83, 'Bi', 'Bismuto', 208.98, 6, 15, 'metal-postransicion', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', 2.02, '+3, +5', 544.7, 1837, '9.78 g/cm³', ['Ciencia de los Materiales', 'Ingeniería de las Reacciones II'], 'Aleaciones fusibles seguras, fármacos y catalizadores Bi-Mo para amoxidación.'],
  [84, 'Po', 'Polonio', 209, 6, 16, 'metaloide', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', 2.0, '+2, +4', 527, 1235, '9.196 g/cm³', ['Química Inorgánica'], 'Metal/metaloide radiactivo natural descubierto por Marie Curie.'],
  [85, 'At', 'Astato', 210, 6, 17, 'halogeno', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', 2.2, '-1, +1', 575, 610, '~6.4 g/cm³', ['Química Inorgánica'], 'Halógeno radiactivo extremadamente escaso en la corteza terrestre.'],
  [86, 'Rn', 'Radón', 222, 6, 18, 'gas-noble', false, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', 2.2, '0, +2', 202, 211.3, '9.73 g/L', ['Seguridad Industrial y Riesgos', 'Gestión Ambiental Industrial'], 'Gas noble radiactivo procedente de la cadena de desintegración del uranio.'],

  [87, 'Fr', 'Francio', 223, 7, 1, 'metal-alcalino', false, '[Rn] 7s¹', 0.7, '+1', 300, 950, '—', ['Química Inorgánica'], 'Metal alcalino altamente radiactivo de vida media muy corta.'],
  [88, 'Ra', 'Radio', 226, 7, 2, 'metal-alcalinoterreo', false, '[Rn] 7s²', 0.9, '+2', 973, 2010, '5.5 g/cm³', ['Química Inorgánica'], 'Alcalinotérreo radiactivo de interés histórico en radioquímica.'],
  // Actínidos (Row 10, Col 4-18)
  [89, 'Ac', 'Actinio', 227, 10, 4, 'actinido', false, '[Rn] 6d¹ 7s²', 1.1, '+3', 1323, 3471, '10.07 g/cm³', ['Química Inorgánica'], 'Elemento cabeza de la serie de los actínidos.'],
  [90, 'Th', 'Torio', 232.04, 10, 5, 'actinido', false, '[Rn] 6d² 7s²', 1.3, '+4', 2023, 5061, '11.72 g/cm³', ['Química Inorgánica'], 'Combustible nuclear alternativo y cerámicas refractarias.'],
  [91, 'Pa', 'Protactinio', 231.04, 10, 6, 'actinido', false, '[Rn] 5f² 6d¹ 7s²', 1.5, '+4, +5', 1841, 4300, '15.37 g/cm³', ['Química Inorgánica'], 'Intermediario radiactivo de la serie del uranio-235.'],
  [92, 'U', 'Uranio', 238.03, 10, 7, 'actinido', false, '[Rn] 5f³ 6d¹ 7s²', 1.38, '+4, +6', 1405.3, 4404, '19.1 g/cm³', ['Termodinámica I', 'Operaciones de Separación'], 'Combustible de fisión nuclear y ejemplo clásico en difusión gaseosa (UF₆).'],
  [93, 'Np', 'Neptunio', 237, 10, 8, 'actinido', false, '[Rn] 5f⁴ 6d¹ 7s²', 1.36, '+4, +5, +6', 917, 4273, '20.45 g/cm³', ['Química Inorgánica'], 'Primer elemento transuránico sintético.'],
  [94, 'Pu', 'Plutonio', 244, 10, 9, 'actinido', false, '[Rn] 5f⁶ 7s²', 1.28, '+3, +4, +5, +6', 912.5, 3501, '19.86 g/cm³', ['Química Inorgánica'], 'Combustible MOX y generadores termoeléctricos para sondas espaciales (Pu-238).'],
  [95, 'Am', 'Americio', 243, 10, 10, 'actinido', false, '[Rn] 5f⁷ 7s²', 1.3, '+3', 1449, 2880, '13.69 g/cm³', ['Seguridad Industrial y Riesgos'], 'Detectores de humo de ionización (Am-241).'],
  [96, 'Cm', 'Curio', 247, 10, 11, 'actinido', false, '[Rn] 5f⁷ 6d¹ 7s²', 1.3, '+3', 1613, 3383, '13.51 g/cm³', ['Química Inorgánica'], 'Espectrómetros de partículas alfa en exploración planetaria.'],
  [97, 'Bk', 'Berkelio', 247, 10, 12, 'actinido', false, '[Rn] 5f⁹ 7s²', 1.3, '+3, +4', 1259, 2900, '14.79 g/cm³', ['Química Inorgánica'], 'Síntesis nuclear de elementos superpesados.'],
  [98, 'Cf', 'Californio', 251, 10, 13, 'actinido', false, '[Rn] 5f¹⁰ 7s²', 1.3, '+3', 1173, 1743, '15.1 g/cm³', ['Ingeniería de Petróleos y Gas'], 'Fuente intensa de neutrones (Cf-252) para perfilaje de pozos petroleros.'],
  [99, 'Es', 'Einstenio', 252, 10, 14, 'actinido', false, '[Rn] 5f¹¹ 7s²', 1.3, '+3', 1133, 1269, '8.84 g/cm³', ['Química Inorgánica'], 'Actínido sintético dedicado exclusivamente a investigación básica.'],
  [100, 'Fm', 'Fermio', 257, 10, 15, 'actinido', false, '[Rn] 5f¹² 7s²', 1.3, '+3', 1800, null, '—', ['Química Inorgánica'], 'Elemental de síntesis nuclear de muy corta vida media.'],
  [101, 'Md', 'Mendelevio', 258, 10, 16, 'actinido', false, '[Rn] 5f¹³ 7s²', 1.3, '+2, +3', 1100, null, '—', ['Química Inorgánica'], 'Actínido sintético nombrado en honor a Dmitri Mendeléyev.'],
  [102, 'No', 'Nobelio', 259, 10, 17, 'actinido', false, '[Rn] 5f¹⁴ 7s²', 1.3, '+2, +3', 1100, null, '—', ['Química Inorgánica'], 'Actínido transuránico producido en aceleradores de partículas.'],
  [103, 'Lr', 'Lawrencio', 266, 10, 18, 'actinido', false, '[Rn] 5f¹⁴ 7s² 7p¹', 1.3, '+3', 1900, null, '—', ['Química Inorgánica'], 'Último elemento de la serie de los actínidos.'],

  [104, 'Rf', 'Rutherfordio', 267, 7, 4, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d² 7s²', null, '+4', 2400, 5800, '—', ['Química Inorgánica'], 'Metal de transición superpesado de estudio teórico y radioquímico.'],
  [105, 'Db', 'Dubnio', 268, 7, 5, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d³ 7s²', null, '+5', null, null, '—', ['Química Inorgánica'], 'Elemento sintético del grupo 5; sin aplicaciones industriales.'],
  [106, 'Sg', 'Seaborgio', 269, 7, 6, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁴ 7s²', null, '+6', null, null, '—', ['Química Inorgánica'], 'Homólogo pesado del wolframio (W).'],
  [107, 'Bh', 'Bohrio', 270, 7, 7, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁵ 7s²', null, '+7', null, null, '—', ['Química Inorgánica'], 'Homólogo sintético del renio (Re).'],
  [108, 'Hs', 'Hassio', 277, 7, 8, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁶ 7s²', null, '+8', null, null, '—', ['Química Inorgánica'], 'Forma un tetróxido volátil análogo al OsO₄.'],
  [109, 'Mt', 'Meitnerio', 278, 7, 9, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁷ 7s²', null, '+3, +4', null, null, '—', ['Química Inorgánica'], 'Elemento sintético nombrado en honor a Lise Meitner.'],
  [110, 'Ds', 'Darmstadtio', 281, 7, 10, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁸ 7s²', null, '0, +2, +4', null, null, '—', ['Química Inorgánica'], 'Elemento superpesado del grupo del platino.'],
  [111, 'Rg', 'Roentgenio', 282, 7, 11, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d⁹ 7s²', null, '+3', null, null, '—', ['Química Inorgánica'], 'Elemento sintético del grupo 11 con fuertes efectos relativistas.'],
  [112, 'Cn', 'Copernicio', 285, 7, 12, 'metal-transicion', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s²', null, '+2', null, null, '—', ['Química Inorgánica'], 'Volatilidad predicha muy alta respecto a homólogos metálicos.'],
  [113, 'Nh', 'Nihonio', 286, 7, 13, 'metal-postransicion', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', null, '+1, +3', 700, 1400, '—', ['Química Inorgánica'], 'Elemento superpesado del grupo 13; investigación en física nuclear.'],
  [114, 'Fl', 'Flerovio', 289, 7, 14, 'metal-postransicion', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', null, '+2', null, null, '—', ['Química Inorgánica'], 'Elemento del grupo 14 con propiedades predichas casi inertes.'],
  [115, 'Mc', 'Moscovio', 290, 7, 15, 'metal-postransicion', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', null, '+1, +3', null, null, '—', ['Química Inorgánica'], 'Elemento sintético de vida media en milisegundos.'],
  [116, 'Lv', 'Livermorio', 293, 7, 16, 'metal-postransicion', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', null, '+2, +4', null, null, '—', ['Química Inorgánica'], 'Elemento sintético del grupo de los calcógenos.'],
  [117, 'Ts', 'Teneso', 294, 7, 17, 'halogeno', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', null, '-1, +1, +3', null, null, '—', ['Química Inorgánica'], 'Halógeno superpesado sintetizado por fusión nuclear.'],
  [118, 'Og', 'Oganesón', 294, 7, 18, 'gas-noble', false, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', null, '0, +2, +4', null, null, '—', ['Química Inorgánica'], 'Último elemento confirmado; podría ser sólido a temperatura ambiente por efectos relativistas.'],
];

export const ELEMENTS: ChemicalElement[] = RAW_ELEMENTS.map((t) => ({
  z: t[0],
  symbol: t[1],
  name: t[2],
  mass: t[3],
  gridRow: t[4],
  gridCol: t[5],
  category: t[6],
  isChemEngKey: t[7],
  electronConfig: t[8],
  electronegativity: t[9],
  oxidationStates: t[10],
  meltingK: t[11],
  boilingK: t[12],
  density: t[13],
  subjects: t[14],
  usesSummary: t[15],
}));

export function getMatterState(el: ChemicalElement, tempK: number): MatterState {
  if (el.meltingK === null && el.boilingK === null) return 'desconocido';
  if (el.meltingK !== null && tempK < el.meltingK) return 'solido';
  if (el.boilingK !== null && tempK >= el.boilingK) return 'gas';
  if (el.meltingK !== null && el.boilingK !== null && tempK >= el.meltingK && tempK < el.boilingK) {
    return 'liquido';
  }
  if (el.meltingK !== null && tempK >= el.meltingK && el.boilingK === null) return 'liquido';
  return 'desconocido';
}

export function kelvinToCelsius(k: number): number {
  return k - 273.15;
}

export function formatTempPair(k: number | null): string {
  if (k === null) return 'Sin dato experimental';
  const c = kelvinToCelsius(k);
  return `${k.toFixed(k < 100 ? 2 : 1)} K (${c.toFixed(1)} °C)`;
}
