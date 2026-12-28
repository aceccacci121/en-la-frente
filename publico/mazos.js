import * as C from './cartas.js';

// Categorias y mazos. Cada carta: Nombre | otras formas de decirlo, separadas por coma | ficha corta para los demas.
// Para sumar cartas alcanza con agregar renglones.

const HISTORIA = `
José de San Martín|san martin|Militar argentino. Libertador de Argentina, Chile y Perú (1778-1850)
Manuel Belgrano|belgrano|Abogado y militar argentino. Creó la bandera (1770-1820)
Juan Domingo Perón|peron,juan peron|Militar y político argentino. Tres veces presidente (1895-1974)
Eva Perón|evita,eva duarte|Actriz y política argentina (1919-1952)
Domingo Faustino Sarmiento|sarmiento,domingo sarmiento|Escritor, educador y presidente argentino (1811-1888)
Juan Manuel de Rosas|rosas|Militar y gobernador de Buenos Aires (1793-1877)
Mariano Moreno|moreno|Abogado argentino. Secretario de la Primera Junta (1778-1811)
Che Guevara|che,ernesto guevara,guevara,ernesto che guevara|Médico y guerrillero argentino de la Revolución cubana (1928-1967)
Jorge Luis Borges|borges|Escritor argentino (1899-1986)
Julio Cortázar|cortazar|Escritor argentino nacido en Bélgica (1914-1984)
Alfonsina Storni|alfonsina,storni|Poeta argentina nacida en Suiza (1892-1938)
René Favaloro|favaloro|Cirujano cardíaco argentino, pionero del bypass (1923-2000)
Luis Federico Leloir|leloir,luis leloir|Científico argentino. Nobel de Química en 1970 (1906-1987)
Raúl Alfonsín|alfonsin|Abogado y presidente argentino desde 1983 (1927-2009)
Simón Bolívar|bolivar|Militar venezolano, libertador de varios países de América (1783-1830)
Túpac Amaru II|tupac amaru,tupac|Líder de una gran rebelión indígena en Perú (1738-1781)
Atahualpa||Último gran emperador inca, siglo XVI
Pancho Villa|villa|Líder de la Revolución mexicana (1878-1923)
Emiliano Zapata|zapata|Líder campesino de la Revolución mexicana (1879-1919)
Frida Kahlo|frida,kahlo|Pintora mexicana (1907-1954)
Fidel Castro|fidel,castro|Líder de la Revolución cubana (1926-2016)
Cristóbal Colón|colon|Navegante. Llegó a América en 1492 (1451-1506)
Napoleón Bonaparte|napoleon,bonaparte|Militar y emperador francés (1769-1821)
Julio César|cesar|Militar y político de la antigua Roma (100-44 a. C.)
Cleopatra||Reina de Egipto (69-30 a. C.)
Alejandro Magno|alejandro|Rey de Macedonia y conquistador (356-323 a. C.)
Sócrates||Filósofo griego, maestro de Platón (siglo V a. C.)
Platón||Filósofo griego, discípulo de Sócrates (siglos V y IV a. C.)
Aristóteles||Filósofo griego, maestro de Alejandro Magno (384-322 a. C.)
Leonardo da Vinci|da vinci,leonardo|Pintor e inventor italiano. Pintó La Gioconda (1452-1519)
Miguel Ángel|michelangelo|Escultor y pintor italiano. Hizo el David (1475-1564)
Galileo Galilei|galileo|Astrónomo y físico italiano (1564-1642)
Isaac Newton|newton|Físico y matemático inglés. Ley de gravedad (1643-1727)
Albert Einstein|einstein|Físico nacido en Alemania. Teoría de la relatividad (1879-1955)
Nikola Tesla|tesla|Ingeniero e inventor de origen serbio. Corriente alterna (1856-1943)
Thomas Edison|edison|Inventor y empresario estadounidense (1847-1931)
Marie Curie|curie|Científica nacida en Polonia. Dos premios Nobel (1867-1934)
Charles Darwin|darwin|Naturalista inglés. Teoría de la evolución (1809-1882)
Stephen Hawking|hawking|Físico inglés. Estudió los agujeros negros (1942-2018)
Alan Turing|turing|Matemático inglés, pionero de la computación (1912-1954)
Ada Lovelace|lovelace|Matemática inglesa, pionera de la programación (1815-1852)
Sigmund Freud|freud|Médico austríaco, creador del psicoanálisis (1856-1939)
Karl Marx|marx,carlos marx|Filósofo y economista alemán (1818-1883)
William Shakespeare|shakespeare|Escritor inglés. Autor de Hamlet (1564-1616)
Miguel de Cervantes|cervantes|Escritor español. Autor del Quijote (1547-1616)
Pablo Picasso|picasso|Pintor español. Pintó el Guernica (1881-1973)
Vincent van Gogh|van gogh|Pintor neerlandés. La noche estrellada (1853-1890)
Salvador Dalí|dali|Pintor surrealista español (1904-1989)
Mozart|wolfgang amadeus mozart,amadeus mozart|Compositor austríaco (1756-1791)
Beethoven|ludwig van beethoven|Compositor alemán (1770-1827)
Juana de Arco||Joven que lideró tropas francesas en el siglo XV
Enrique VIII|enrique octavo,enrique 8|Rey de Inglaterra. Se casó seis veces (1491-1547)
Reina Isabel II|isabel segunda,isabel 2,isabel ii,reina isabel,reina isabel segunda|Reina del Reino Unido durante 70 años (1926-2022)
María Antonieta||Reina de Francia en tiempos de la Revolución (1755-1793)
Abraham Lincoln|lincoln|Presidente de Estados Unidos en la Guerra Civil (1809-1865)
George Washington|washington|Primer presidente de Estados Unidos (1732-1799)
John F. Kennedy|kennedy,john kennedy,jfk|Presidente de Estados Unidos (1917-1963)
Martin Luther King|luther king|Líder estadounidense por los derechos civiles (1929-1968)
Nelson Mandela|mandela|Líder contra el apartheid y presidente de Sudáfrica (1918-2013)
Mahatma Gandhi|gandhi|Líder de la independencia de la India (1869-1948)
Winston Churchill|churchill|Primer ministro británico en la Segunda Guerra Mundial (1874-1965)
Lenin|vladimir lenin|Líder de la Revolución rusa (1870-1924)
Gengis Kan|genghis khan,gengis khan|Fundador del Imperio mongol, siglos XII y XIII
Neil Armstrong|armstrong|Astronauta. Primera persona en pisar la Luna (1930-2012)
Yuri Gagarin|gagarin|Cosmonauta soviético. Primera persona en el espacio (1934-1968)
Amelia Earhart|earhart|Aviadora estadounidense. Desapareció en vuelo en 1937
Charles Chaplin|chaplin,charlie chaplin,charlot|Actor y director inglés de cine mudo (1889-1977)
Walt Disney|disney|Productor de cine y animación estadounidense (1901-1966)
Marilyn Monroe|marilyn,monroe|Actriz estadounidense (1926-1962)
Ana Frank|anne frank|Joven judía autora de un famoso diario (1929-1945)
Florence Nightingale|nightingale|Inglesa, pionera de la enfermería moderna (1820-1910)
`;

const FUTBOL = `
Diego Maradona|maradona,diego,el diego|Mediocampista argentino. Campeón mundial en 1986. Napoli y Boca
Lionel Messi|messi,leo messi|Delantero argentino. Campeón mundial en 2022. Barcelona
Mario Kempes|kempes|Delantero argentino. Campeón y goleador del Mundial 1978
Juan Román Riquelme|riquelme,roman,roman riquelme|Enganche argentino, ídolo de Boca
Gabriel Batistuta|batistuta,batigol|Delantero argentino, ídolo de la Fiorentina
Carlos Tevez|tevez,carlitos tevez,apache|Delantero argentino. Boca, Manchester United y Juventus
Sergio Agüero|aguero,kun aguero,kun|Delantero argentino, ídolo del Manchester City
Ángel Di María|di maria,fideo di maria,fideo|Extremo argentino. Hizo un gol en la final de 2022
Emiliano Martínez|dibu martinez,dibu,martinez|Arquero argentino. Campeón mundial en 2022
Julián Álvarez|julian,alvarez|Delantero argentino surgido en River. Campeón mundial en 2022
Enzo Fernández|enzo|Mediocampista argentino. Mejor jugador joven del Mundial 2022
Rodrigo De Paul|de paul|Mediocampista argentino. Campeón mundial en 2022
Alexis Mac Allister|mac allister|Mediocampista argentino. Campeón mundial en 2022
Lautaro Martínez|lautaro,martinez,toro martinez|Delantero argentino, goleador del Inter
Nicolás Otamendi|otamendi|Defensor argentino. Campeón mundial en 2022
Javier Mascherano|mascherano,masche|Mediocampista y defensor argentino. River y Barcelona
Javier Zanetti|zanetti,pupi zanetti|Lateral argentino, capitán histórico del Inter
Juan Sebastián Verón|veron,brujita veron,la brujita|Mediocampista argentino, ídolo de Estudiantes
Hernán Crespo|crespo|Delantero argentino. River, Parma y Milan
Ariel Ortega|ortega,burrito ortega,burrito|Mediocampista argentino, ídolo de River
Enzo Francescoli|francescoli|Uruguayo, ídolo de River
Martín Palermo|palermo|Delantero argentino, máximo goleador de Boca
Fernando Redondo|redondo|Mediocampista argentino. Real Madrid
Diego Simeone|simeone,cholo simeone,cholo|Mediocampista argentino, después técnico del Atlético de Madrid
Daniel Passarella|passarella|Defensor argentino. Capitán campeón en 1978
Sergio Goycochea|goycochea,goyco|Arquero argentino. Atajó penales en el Mundial 1990
Claudio Caniggia|caniggia|Delantero argentino. Le hizo un gol a Brasil en 1990
Oscar Ruggeri|ruggeri,cabezon ruggeri|Defensor argentino. Campeón mundial en 1986
Ricardo Bochini|bochini|Mediocampista argentino, ídolo de Independiente
Alfredo Di Stéfano|di stefano|Delantero nacido en Argentina, leyenda del Real Madrid
Gonzalo Higuaín|higuain,pipita,pipita higuain|Delantero argentino. Real Madrid, Napoli y Juventus
Paulo Dybala|dybala|Delantero argentino. Juventus y Roma
Marcelo Gallardo|gallardo,muñeco gallardo|Mediocampista argentino, después técnico multicampeón de River
Guillermo Barros Schelotto|barros schelotto,guillermo,schelotto|Delantero argentino, ídolo de Boca
Pelé||Delantero brasileño. Tres veces campeón mundial
Ronaldo Nazário|ronaldo|Delantero brasileño. Goleador del Mundial 2002
Ronaldinho||Mediocampista brasileño, ídolo del Barcelona
Neymar||Delantero brasileño. Santos, Barcelona y PSG
Kaká||Mediocampista brasileño. Balón de Oro en 2007
Roberto Carlos||Lateral izquierdo brasileño, famoso por sus tiros libres
Cristiano Ronaldo|cristiano,cr7,ronaldo|Delantero portugués. Manchester United y Real Madrid
Kylian Mbappé|mbappe|Delantero francés. Campeón mundial en 2018
Zinedine Zidane|zidane,zizou|Mediocampista francés. Campeón mundial en 1998
Thierry Henry|henry|Delantero francés, ídolo del Arsenal
Antoine Griezmann|griezmann|Delantero francés. Campeón mundial en 2018
Karim Benzema|benzema|Delantero francés. Balón de Oro en 2022
Andrés Iniesta|iniesta|Mediocampista español. Hizo el gol de la final de 2010
Xavi Hernández|xavi|Mediocampista español. Campeón mundial en 2010
Iker Casillas|casillas|Arquero español. Capitán campeón en 2010
Sergio Ramos|ramos|Defensor español. Campeón mundial en 2010
Lamine Yamal|yamal|Extremo español surgido en el Barcelona
David Beckham|beckham|Mediocampista inglés, famoso por sus centros y tiros libres
Harry Kane|kane|Delantero inglés, goleador histórico de su selección
Gianluigi Buffon|buffon|Arquero italiano. Campeón mundial en 2006
Andrea Pirlo|pirlo|Mediocampista italiano. Campeón mundial en 2006
Paolo Maldini|maldini|Defensor italiano. Toda su carrera en el Milan
Roberto Baggio|baggio|Delantero italiano. Erró el penal de la final de 1994
Johan Cruyff|cruyff|Delantero neerlandés, figura del Ajax y del Barcelona
Franz Beckenbauer|beckenbauer|Defensor alemán. Campeón mundial como jugador y como técnico
Robert Lewandowski|lewandowski|Delantero polaco. Bayern Múnich y Barcelona
Luka Modric|modric|Mediocampista croata. Balón de Oro en 2018
Luis Suárez|suarez,luisito suarez|Delantero uruguayo. Liverpool y Barcelona
Edinson Cavani|cavani|Delantero uruguayo. Napoli, PSG y Boca
Diego Forlán|forlan|Delantero uruguayo. Mejor jugador del Mundial 2010
Carlos Valderrama|valderrama,pibe valderrama|Mediocampista colombiano, famoso por su pelo
James Rodríguez|james|Mediocampista colombiano. Goleador del Mundial 2014
Zlatan Ibrahimovic|ibrahimovic,zlatan,ibra|Delantero sueco. Jugó en clubes gigantes de Europa
Erling Haaland|haaland|Delantero noruego, goleador del Manchester City
Mohamed Salah|salah|Delantero egipcio, ídolo del Liverpool
Didier Drogba|drogba|Delantero de Costa de Marfil, ídolo del Chelsea
Lev Yashin|yashin,la araña negra|Arquero soviético. El único arquero que ganó el Balón de Oro masculino
Marta|marta da silva|Delantera brasileña, máxima goleadora de los mundiales femeninos
Estefanía Banini|banini|Mediocampista argentina, figura de la selección femenina
Alexia Putellas|alexia,putellas|Mediocampista española. Ganó dos Balones de Oro
`;

const MUSICA = `
Charly García|charly,garcia|Músico argentino. Sui Generis, Serú Girán y solista
Luis Alberto Spinetta|spinetta,el flaco spinetta|Músico argentino. Almendra y Pescado Rabioso
Gustavo Cerati|cerati|Cantante y guitarrista argentino, líder de Soda Stereo
Soda Stereo|soda|Trío de rock argentino de los 80 y 90
Fito Páez|fito,paez|Músico rosarino. Autor de El amor después del amor
León Gieco|gieco|Cantautor argentino. Autor de Sólo le pido a Dios
Mercedes Sosa|la negra sosa|Cantante argentina de folclore
Carlos Gardel|gardel|Cantante, máxima figura del tango
Astor Piazzolla|piazzolla|Bandoneonista y compositor argentino de tango
Los Redondos|patricio rey y sus redonditos de ricota,redonditos de ricota,patricio rey|Banda de rock argentina con el Indio Solari
Indio Solari|indio|Cantante argentino, voz de Los Redondos
Sumo||Banda argentina de los 80 liderada por Luca Prodan
Divididos||Trío de rock argentino surgido de Sumo
Babasónicos||Banda de rock argentina, con Adrián Dárgelos
Los Auténticos Decadentes|decadentes|Banda argentina de ska, cumbia y fiesta
Los Fabulosos Cadillacs|cadillacs,fabulosos cadillacs|Banda argentina de ska. Autores de Matador
La Renga|renga|Banda de rock argentina de Mataderos
Los Piojos|piojos|Banda de rock argentina, con Andrés Ciro Martínez
Andrés Calamaro|calamaro|Cantautor argentino. También en Los Rodríguez
Abel Pintos|abel|Cantante argentino de folclore y pop
Tini Stoessel|tini|Cantante argentina. Fue Violetta en la tele
Lali Espósito|lali|Cantante y actriz argentina de pop
María Becerra|becerra|Cantante argentina de música urbana
Duki||Cantante argentino de trap
Bizarrap|biza|Productor argentino, famoso por sus sesiones
Trueno||Rapero argentino de La Boca
Nicki Nicole||Cantante rosarina de música urbana
Wos||Rapero y cantante argentino surgido del freestyle
Rodrigo Bueno|rodrigo,potro rodrigo,el potro|Cantante cordobés de cuarteto
Gilda||Cantante argentina de cumbia
Sandro||Cantante argentino de balada y rock
Soledad Pastorutti|soledad,la sole,sole|Cantante argentina de folclore, de Arequito
La Mona Jiménez|la mona,mona jimenez,carlos jimenez|Cantante cordobés de cuarteto
Damas Gratis||Banda argentina de cumbia villera, con Pablo Lescano
The Beatles|beatles|Banda inglesa de los 60, de Liverpool
The Rolling Stones|rolling stones,los rolling,los stones,stones|Banda inglesa de rock, con Mick Jagger
Queen||Banda inglesa de rock, con Freddie Mercury
Freddie Mercury|mercury|Cantante de Queen
Pink Floyd||Banda inglesa. Autores de The Wall
Led Zeppelin||Banda inglesa de rock de los 70
AC/DC|acdc|Banda australiana de rock, con Angus Young
Metallica||Banda estadounidense de metal
Nirvana||Banda estadounidense de grunge, con Kurt Cobain
Ramones||Banda estadounidense de punk
U2||Banda irlandesa de rock, con Bono
Coldplay||Banda inglesa, con Chris Martin
Guns N' Roses|guns and roses,guns|Banda estadounidense de rock, con Axl Rose y Slash
Oasis||Banda inglesa de los hermanos Gallagher
Michael Jackson|jackson|Cantante estadounidense, el rey del pop
Madonna||Cantante estadounidense, la reina del pop
Elvis Presley|elvis,presley|Cantante estadounidense, el rey del rock and roll
Bob Marley|marley|Cantante jamaiquino de reggae
David Bowie|bowie|Cantante y compositor inglés
Elton John||Cantante y pianista inglés
Whitney Houston|whitney|Cantante estadounidense. Protagonizó El guardaespaldas
ABBA||Grupo sueco de pop de los 70
Beyoncé||Cantante estadounidense. Empezó en Destiny's Child
Rihanna||Cantante de Barbados
Taylor Swift|taylor|Cantante estadounidense de pop y country
Lady Gaga|gaga|Cantante y actriz estadounidense
Adele||Cantante inglesa de baladas
Billie Eilish||Cantante estadounidense de pop
Dua Lipa||Cantante británica de pop
Bruno Mars||Cantante estadounidense nacido en Hawái
Eminem||Rapero blanco estadounidense de Detroit
Daft Punk||Dúo francés de música electrónica, con cascos de robot
BTS||Grupo surcoreano de k-pop
Shakira||Cantante colombiana
Karol G||Cantante colombiana de música urbana
Bad Bunny|benito|Cantante puertorriqueño de trap y reguetón
Daddy Yankee||Cantante puertorriqueño de reguetón. Autor de Gasolina
Ricky Martin||Cantante puertorriqueño de pop
Luis Miguel|luismi|Cantante mexicano de baladas y boleros
Maná||Banda mexicana de rock pop
Rosalía||Cantante española que mezcla flamenco y pop
Joaquín Sabina|sabina|Cantautor español
Joan Manuel Serrat|serrat|Cantautor catalán
`;

const leer = texto => texto.trim().split('\n').map(r => {
  const [nombre, otras, ficha] = r.split('|');
  return { nombre, otras: otras ? otras.split(',') : [], ficha };
});

export const MONTOS = [1, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 5e6, 1e7, 1e8, 1e9];

// tipo: numero (del 1 al max), monto (de la lista) o texto (un nombre).
// persona: la carta es alguien, asi que se dice "Ana es Tesla" y no "Ana tiene Tesla".
export const TEMAS = {
  numeros: { nombre: 'Números', tipo: 'numero', elegi: 'un número', sugerencias: ['¿Es mayor que ', '¿Está entre ', '¿Es par?', '¿Es múltiplo de ', '¿Termina en ', '¿Es primo?'] },
  historia: { persona: true, nombre: 'Personajes históricos', tipo: 'texto', elegi: 'un personaje histórico', mazo: leer(HISTORIA), sugerencias: ['¿Fue político?', '¿Nació en Argentina?', '¿Era mujer?', '¿Vivió en el siglo XX?', '¿Se dedicó a la ciencia?', '¿Fue artista?', '¿Fue militar?'] },
  futbol: { persona: true, nombre: 'Futbolistas', tipo: 'texto', elegi: 'un futbolista', mazo: leer(FUTBOL), sugerencias: ['¿Es argentino?', '¿Es delantero?', '¿Ganó un Mundial?', '¿Está retirado?', '¿Jugó en Boca?', '¿Jugó en River?', '¿Jugó en Europa?'] },
  musica: { persona: true, nombre: 'Bandas y cantantes', tipo: 'texto', elegi: 'una banda o cantante', mazo: leer(MUSICA), sugerencias: ['¿Es una banda?', '¿Canta en español?', '¿Es de Argentina?', '¿Es mujer?', '¿Hace rock?', '¿Es de antes del 2000?'] },
  dolares: { nombre: 'Dólares', tipo: 'monto', elegi: 'un monto', sugerencias: ['¿Me alcanza para ', '¿Puedo comprar ', '¿Me compro un celular nuevo?', '¿Puedo viajar a Europa?', '¿Me compro un auto usado?', '¿Me compro una casa?', '¿Podría vivir sin trabajar?'] },
  peliculas: { nombre: 'Películas', tipo: 'texto', elegi: 'una película', mazo: leer(C.PELICULAS), sugerencias: ['¿Es animada?', '¿Es argentina?', '¿Es de terror?', '¿Es comedia?', '¿Es de los 90?', '¿Tiene más de una parte?', '¿Ganó un Oscar?'] },
  series: { nombre: 'Series y tele', tipo: 'texto', elegi: 'una serie', mazo: leer(C.SERIES), sugerencias: ['¿Es animada?', '¿Es argentina?', '¿Es de comedia?', '¿Está en Netflix?', '¿Es para chicos?', '¿Hay crímenes?', '¿Todos la vimos?'] },
  ficcion: { nombre: 'Personajes de ficción', persona: true, tipo: 'texto', elegi: 'un personaje de ficción', mazo: leer(C.FICCION), sugerencias: ['¿Es humano?', '¿Es superhéroe?', '¿Es mujer?', '¿Es malo?', '¿Es de un cuento?', '¿Es de Disney?', '¿Es animado?'] },
  actores: { nombre: 'Actores y tele', persona: true, tipo: 'texto', elegi: 'un actor o famoso de la tele', mazo: leer(C.ACTORES), sugerencias: ['¿Es de Argentina?', '¿Es mujer?', '¿Hace comedia?', '¿Es de Estados Unidos?', '¿Ganó un Oscar?', '¿Hizo de superhéroe?'] },
  deportistas: { nombre: 'Otros deportistas', persona: true, tipo: 'texto', elegi: 'un deportista', mazo: leer(C.DEPORTISTAS), sugerencias: ['¿Es de Argentina?', '¿Juega al tenis?', '¿Juega al básquet?', '¿Es mujer?', '¿Está retirado?', '¿Es piloto?', '¿Ganó una medalla olímpica?'] },
  clubes: { nombre: 'Clubes de fútbol', tipo: 'texto', elegi: 'un club', mazo: leer(C.CLUBES), sugerencias: ['¿Es argentino?', '¿Es europeo?', '¿Tiene rojo en la camiseta?', '¿Ganó la Libertadores?', '¿Jugó Messi ahí?', '¿Jugó Maradona ahí?'] },
  animales: { nombre: 'Animales', tipo: 'texto', elegi: 'un animal', mazo: leer(C.ANIMALES), sugerencias: ['¿Es mamífero?', '¿Vive en el agua?', '¿Vuela?', '¿Es más grande que una persona?', '¿Come carne?', '¿Puede ser mascota?', '¿Hay en Argentina?'] },
  paises: { nombre: 'Países', tipo: 'texto', elegi: 'un país', mazo: leer(C.PAISES), sugerencias: ['¿Está en América?', '¿Está en Europa?', '¿Está en Asia?', '¿Se habla español?', '¿Tiene mar?', '¿Ganó un Mundial?', '¿Hace frío?'] },
  lugares: { nombre: 'Ciudades y lugares', tipo: 'texto', elegi: 'un lugar', mazo: leer(C.LUGARES), sugerencias: ['¿Está en Argentina?', '¿Es una ciudad?', '¿Es un monumento?', '¿Es natural?', '¿Está en Europa?', '¿Tiene playa?', '¿Fuiste alguna vez?'] },
  comidas: { nombre: 'Comidas y bebidas', tipo: 'texto', elegi: 'una comida o bebida', mazo: leer(C.COMIDAS), sugerencias: ['¿Es dulce?', '¿Se come caliente?', '¿Es una fruta?', '¿Tiene carne?', '¿Se toma?', '¿Es típico de Argentina?', '¿Se come con la mano?'] },
  objetos: { nombre: 'Objetos', tipo: 'texto', elegi: 'un objeto', mazo: leer(C.OBJETOS), sugerencias: ['¿Está en la cocina?', '¿Está en el baño?', '¿Usa electricidad?', '¿Entra en un bolsillo?', '¿Se usa todos los días?', '¿Es de metal?', '¿Hay uno acá?'] },
  profesiones: { nombre: 'Profesiones', persona: true, tipo: 'texto', elegi: 'una profesión', mazo: leer(C.PROFESIONES), sugerencias: ['¿Hay que estudiar en la facultad?', '¿Usa uniforme?', '¿Trabaja al aire libre?', '¿Es peligroso?', '¿Trabaja con las manos?', '¿Atiende gente?', '¿Gana bien?'] },
  marcas: { nombre: 'Marcas', tipo: 'texto', elegi: 'una marca', mazo: leer(C.MARCAS), sugerencias: ['¿Es de comida o bebida?', '¿Es argentina?', '¿Es de ropa?', '¿Es de tecnología?', '¿Es de autos?', '¿Es cara?', '¿La usamos todos?'] },
  videojuegos: { nombre: 'Videojuegos', tipo: 'texto', elegi: 'un videojuego', mazo: leer(C.VIDEOJUEGOS), sugerencias: ['¿Hay disparos?', '¿Es de Nintendo?', '¿Se juega en el celular?', '¿Es de deportes?', '¿Es de los 80 o 90?', '¿Se juega en línea?'] },
  argentina: { nombre: 'Bien argentino', tipo: 'texto', elegi: 'algo bien argentino', mazo: leer(C.ARGENTINA), sugerencias: ['¿Se come o se toma?', '¿Es un objeto?', '¿Es una fecha?', '¿Tiene que ver con el fútbol?', '¿Es del campo?', '¿Es música?', '¿Es un lugar?'] },
  propio: { nombre: 'Mazo propio', tipo: 'texto', elegi: 'lo que quieras', mazo: [], sugerencias: ['¿Es una persona?', '¿Lo conocemos todos?', '¿Es famoso?', '¿Está acá con nosotros?', '¿Es un animal?', '¿Se puede comer?'] },
};

// Todas las cartas juntas. La ficha dice de que categoria viene cada una.
const vistas = new Set();
TEMAS.mezcla = {
  nombre: 'Mezcla de todo', tipo: 'texto', elegi: 'lo que quieras',
  mazo: Object.values(TEMAS).flatMap(t => (t.mazo ?? []).map(c => ({ ...c, ficha: `${t.nombre}. ${c.ficha}`.trim() })))
    .filter(c => !vistas.has(c.nombre) && vistas.add(c.nombre)),
  sugerencias: ['¿Es una persona?', '¿Es real?', '¿Está vivo?', '¿Se puede comprar?', '¿Es de Argentina?', '¿Es más grande que una casa?', '¿Se puede comer?'],
};

// Como se muestran al elegir categoria.
export const GRUPOS = [
  ['Personas', ['historia', 'futbol', 'deportistas', 'musica', 'actores', 'profesiones']],
  ['Pantallas y cuentos', ['peliculas', 'series', 'ficcion', 'videojuegos']],
  ['El mundo', ['animales', 'paises', 'lugares', 'argentina']],
  ['Cosas', ['comidas', 'objetos', 'marcas', 'clubes']],
  ['Con números', ['numeros', 'dolares']],
  ['Sorpresa', ['mezcla', 'propio']],
];

export function ficha(tema, nombre) {
  return TEMAS[tema].mazo?.find(c => c.nombre === nombre)?.ficha ?? '';
}

export function dolares(n) {
  if (n >= 1e9) return 'US$ 1.000 millones';
  if (n >= 1e6) return `US$ ${n / 1e6} ${n === 1e6 ? 'millón' : 'millones'}`;
  return `US$ ${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;
}

// ---------- Comparar nombres ----------
const plano = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:el|la|los|las|the|a|un|una) (?=.)/, '');

function distancia(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] !== b[j - 1]));
    fila = nueva;
  }
  return fila[b.length];
}

// Con tolerante, perdona uno o dos errores de tipeo o de dictado.
export function coincide(tema, nombre, texto, tolerante = false) {
  const t = plano(texto);
  if (!t) return false;
  const carta = TEMAS[tema].mazo.find(c => c.nombre === nombre);
  return [nombre, ...(carta?.otras ?? [])].map(plano).some(f => f === t || f.replaceAll(' ', '') === t.replaceAll(' ', '')
    || (tolerante && f.length >= 5 && distancia(f, t) <= (f.length >= 9 ? 2 : 1)));
}
export const buscar = (tema, texto) => TEMAS[tema].mazo.find(c => coincide(tema, c.nombre, texto))?.nombre ?? null;
