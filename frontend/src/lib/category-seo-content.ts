/**
 * Contenido SEO único (5 secciones H2 + párrafo) para páginas de categoría y
 * subcategoría. Se renderiza debajo del listado de productos.
 *
 * Cada slug tiene texto propio orientado a búsquedas locales (Lanús, Zona Sur,
 * AMBA), compra mayorista/minorista y criterios de elección, sin repetir
 * párrafos entre categorías.
 */

export interface CategorySeoSection {
  heading: string;
  body: string;
}

export interface CategorySeoContent {
  metaDescription: string;
  sections: CategorySeoSection[];
}

export const CATEGORY_SEO_CONTENT: Record<string, CategorySeoContent> = {
  'todas': {
    metaDescription: 'Catálogo completo de tecnología en Lanús: computación, notebooks, componentes, celulares, audio, cámaras y gaming con precios mayoristas y minoristas.',
    sections: [
      {
        heading: 'Catálogo de tecnología completo en Lanús',
        body: 'En esta página reunimos todo el catálogo disponible de Lanús Computación: desde computadoras armadas y notebooks hasta componentes, periféricos, celulares, accesorios, cámaras de seguridad y equipamiento de audio y video. Podés recorrer todas las categorías en un solo lugar o usar el menú lateral para filtrar por rubro y marca.',
      },
      {
        heading: 'Precios actualizados en pesos y opciones de compra',
        body: 'Los precios se recalculan automáticamente cuando cambia la cotización del dólar BCRA y se sincronizan con el stock real del depósito. Si un producto no tiene precio cargado o figura como consultar precio, escribinos y te pasamos una cotización actualizada. Trabajamos con venta minorista y precios mayoristas para cuentas B2B aprobadas.',
      },
      {
        heading: 'Tecnología para hogar, oficina, comercio y revendedores',
        body: 'Atendemos a familias que buscan una notebook para estudiar o trabajar, comercios que necesitan equipos de punto de venta, oficinas que renuevan PCs y monitores, y revendedores que compran por volumen. También asesoramos a instaladores de redes y cámaras que necesitan materiales de forma recurrente en Lanús y la Zona Sur.',
      },
      {
        heading: 'Cómo encontrar rápido lo que necesitás',
        body: 'Usá el buscador por nombre, marca o modelo, o entrá a la categoría correspondiente para ver filtros por marca y rango de precio. Las fichas de producto muestran stock disponible, características principales y productos relacionados. Si dudás entre dos modelos, contanos para qué lo vas a usar y te recomendamos la opción más conveniente según presupuesto y rendimiento.',
      },
      {
        heading: 'Envíos, garantía y atención personalizada',
        body: 'Coordinamos entregas en Lanús, Zona Sur y AMBA, además de envíos al resto del país. Todos los productos nuevos cuentan con garantía y respaldo postventa. Antes de comprar podés consultarnos por WhatsApp o desde la página de contacto para confirmar compatibilidad, stock actual y condiciones de facturación.',
      },
    ],
  },

  'computacion': {
    metaDescription: 'Computación en Lanús: notebooks, PC armadas, monitores, componentes, almacenamiento, impresión y conectividad con precios minoristas y mayoristas.',
    sections: [
      {
        heading: 'Computación para estudiar, trabajar y jugar en Lanús',
        body: 'La categoría Computación reúne todo lo necesario para armar, actualizar o renovar un equipo: PCs armadas, notebooks, monitores, placas de video, memorias RAM, discos SSD, fuentes, gabinetes, impresoras y redes. Es la sección más amplia del catálogo y está pensada tanto para usuarios finales como para empresas y revendedores de la Zona Sur.',
      },
      {
        heading: 'Marcas y componentes disponibles en stock',
        body: 'Trabajamos con marcas reconocidas como ASUS, Lenovo, HP, Acer, MSI, Gigabyte, Corsair, Kingston, Western Digital, Logitech, Epson y Brother, entre otras. El stock se actualiza desde el depósito mayorista y se sincroniza con Mercado Libre, por lo que los productos publicados reflejan disponibilidad real sujeta a variaciones del día.',
      },
      {
        heading: 'Armado de PC a medida y upgrades',
        body: 'Si ya tenés un equipo y querés mejorar el rendimiento, podés cambiar el disco por un SSD, ampliar la memoria RAM, renovar la placa de video o la fuente. También armamos computadoras completas según tu presupuesto para oficina, diseño, programación o gaming. Contanos el procesador, motherboard y uso previsto para verificar compatibilidad antes de comprar.',
      },
      {
        heading: 'Equipamiento para empresas, comercios y profesionales',
        body: 'Las PyMEs y comercios de Lanús encuentran acá equipos para puestos administrativos, atención al público, facturación y control de stock. Ofrecemos precios mayoristas a cuentas B2B aprobadas y cotizaciones por volumen para escuelas, estudios contables, consultorios y áreas de sistemas que necesitan estandarizar su parque de computadoras.',
      },
      {
        heading: 'Asesoramiento, garantía y entrega en Zona Sur',
        body: 'Cada equipo nuevo se entrega con garantía y soporte para configuración básica. Podés consultar compatibilidad de componentes, consumo de la fuente o capacidad del gabinete antes de cerrar la compra. Hacemos entregas coordinadas en Lanús y alrededores y despachamos al interior del país con embalaje protegido.',
      },
    ],
  },

  'pc': {
    metaDescription: 'PC armadas y notebooks en Lanús: equipos para oficina, estudio, diseño y gaming con precio actualizado y garantía. Minorista y mayorista.',
    sections: [
      {
        heading: 'PC armadas y notebooks listas para usar',
        body: 'Esta subcategoría agrupa computadoras armadas y notebooks nuevas listas para trabajar o estudiar. Encontrás equipos con procesadores Intel Core o AMD Ryzen, distintos niveles de memoria RAM y almacenamiento SSD, pantallas de 14, 15,6 y 16 pulgadas, y configuraciones con placa de video dedicada para tareas creativas o gaming.',
      },
      {
        heading: 'Opciones para oficina, estudio y home office',
        body: 'Si necesitás un equipo confiable para planillas, navegación, videollamadas y facturación, las notebooks con 8 GB o 16 GB de RAM y SSD de 512 GB son la opción más equilibrada. Para puestos fijos, una PC de escritorio permite actualizar componentes con el tiempo y suele tener mejor relación precio-rendimiento que una notebook equivalente.',
      },
      {
        heading: 'Equipos para gaming, diseño y edición',
        body: 'Los modelos con placas RTX, procesadores de varios núcleos y pantallas de alta frecuencia están orientados a jugadores, editores de video, diseñadores y estudiantes de carreras técnicas. Antes de elegir, revisá la potencia de la fuente, la refrigeración y la compatibilidad del procesador con la motherboard si armás o ampliás un equipo de escritorio.',
      },
      {
        heading: 'Relación precio-rendimiento y stock real',
        body: 'Los precios se actualizan según la cotización del dólar BCRA y el stock se descuenta con cada venta. Compará las fichas para ver memoria, almacenamiento, procesador y placa de video. Si un modelo aparece como consultar precio, puede estar sin stock o pendiente de actualización: consultanos y te ofrecemos alternativas similares disponibles.',
      },
      {
        heading: 'Compra minorista y mayorista con garantía',
        body: 'Atendemos compras individuales y pedidos corporativos de varias unidades. Las cuentas B2B aprobadas acceden a precios mayoristas y condiciones especiales para reposición de equipos. Todas las computadoras y notebooks son nuevas y cuentan con garantía; coordinamos entrega en Lanús, Zona Sur y AMBA.',
      },
    ],
  },

  'almacenamiento': {
    metaDescription: 'Almacenamiento en Lanús: discos SSD, HDD, discos externos, pen drives y tarjetas de memoria con precio actualizado y garantía.',
    sections: [
      {
        heading: 'Discos SSD, HDD y almacenamiento externo',
        body: 'En esta categoría reunimos soluciones para guardar y acelerar tus datos: discos SSD SATA y NVMe, discos rígidos internos de 3,5 y 2,5 pulgadas, discos externos portátiles, pen drives y tarjetas de memoria. Son productos clave para renovar una PC lenta, ampliar una notebook o respaldar información de oficina.',
      },
      {
        heading: 'SSD o HDD: cuál conviene según el uso',
        body: 'Un SSD multiplica la velocidad de arranque y de apertura de programas, por lo que es la mejor mejora para sistemas operativos y aplicaciones. El HDD sigue siendo más económico por terabyte para archivos grandes, copias de seguridad y vigilancia. Para equipos con una sola bahía, un SSD de 480 GB o 1 TB suele ser el punto de equilibrio ideal.',
      },
      {
        heading: 'Capacidades, formatos y compatibilidad',
        body: 'Revisá si tu equipo usa SATA o NVMe M.2, y si el disco será interno o externo. Las unidades de 2,5 pulgadas entran en notebooks y gabinetes; las de 3,5 pulgadas requieren bahía de escritorio. Las memorias microSD y pendrives son prácticos para cámaras, celulares, impresoras y transferencia rápida entre equipos.',
      },
      {
        heading: 'Marcas confiables y rendimiento sostenido',
        body: 'Trabajamos con fabricantes como Kingston, Western Digital, Seagate, Crucial, Sandisk y Lexar. Además de la capacidad, mirá la interfaz, la velocidad declarada y la resistencia del modelo. Para respaldos importantes conviene mantener copias en dos medios distintos y revisar periódicamente la salud del disco con herramientas del sistema.',
      },
      {
        heading: 'Precios de discos y entrega en Lanús',
        body: 'El stock y los precios se actualizan junto con la cotización del dólar BCRA. Podés comprar online o consultarnos por WhatsApp para confirmar compatibilidad con tu PC o notebook. Entregamos en Lanús, Zona Sur y AMBA, y ofrecemos precios mayoristas a cuentas B2B y revendedores.',
      },
    ],
  },

  'memorias': {
    metaDescription: 'Memorias RAM, memorias flash y pen drives en Lanús. DDR4, DDR5, módulos para PC y notebook con precio actualizado y asesoramiento de compatibilidad.',
    sections: [
      {
        heading: 'Memorias RAM y almacenamiento flash',
        body: 'Esta sección incluye módulos de memoria RAM para computadoras de escritorio y notebooks, además de memorias flash y pen drives. Ampliar la RAM permite trabajar con más pestañas, programas de diseño, máquinas virtuales o juegos exigentes sin que el equipo se vuelva lento por falta de memoria.',
      },
      {
        heading: 'DDR4, DDR5 y formato para notebook',
        body: 'Antes de comprar verificá qué generación admite tu placa madre o notebook: DDR3, DDR4 o DDR5 no son intercambiables físicamente. También cambia el formato DIMM para escritorio y SO-DIMM para portátiles. La frecuencia debe ser compatible con el equipo; si instalás un módulo más rápido, normalmente funcionará a la velocidad que soporte la placa.',
      },
      {
        heading: 'Capacidad y canales dobles',
        body: 'Para oficina y estudio, 16 GB suelen alcanzar para multitarea cómoda; para edición, programación o gaming, 32 GB ofrecen más margen. Si tu equipo tiene dos ranuras libres, colocar dos módulos iguales aprovecha el modo dual channel. Revisá cuántas ranuras están ocupadas y la capacidad máxima soportada antes de ampliar.',
      },
      {
        heading: 'Marcas y fiabilidad',
        body: 'Ofrecemos módulos de marcas como Kingston, Corsair, Crucial, ADATA y Team Group, con distintas latencias, disipadores y perfiles XMP/EXPO para equipos compatibles. Para uso profesional conviene priorizar estabilidad y garantía; para gaming, el perfil XMP permite aprovechar la frecuencia anunciada activándolo desde la BIOS.',
      },
      {
        heading: 'Asesoramiento de memoria RAM en Lanús',
        body: 'Si no sabés qué memoria corresponde a tu modelo de PC o notebook, pasanos la marca y modelo del equipo y te indicamos la opción correcta. Los precios se actualizan según el dólar BCRA y el stock es real. Hacemos envíos a Lanús, Zona Sur y todo el país, con precios mayoristas para cuentas B2B.',
      },
    ],
  },

  'componentes-pc': {
    metaDescription: 'Componentes de PC en Lanús: procesadores, motherboards, placas de video, gabinetes, coolers y fuentes. Precios actualizados minorista y mayorista.',
    sections: [
      {
        heading: 'Componentes esenciales para armar o actualizar una PC',
        body: 'La subcategoría Componentes de PC reúne las piezas centrales de una computadora: procesadores Intel y AMD, motherboards, placas de video, gabinetes, refrigeración y fuentes. Es ideal para quienes arman un equipo desde cero, cambian una pieza puntual o necesitan repuestos para mantener funcionando computadoras de oficina y gaming.',
      },
      {
        heading: 'Procesadores y motherboards compatibles',
        body: 'Lo primero es definir el socket y el chipset: un procesador Intel LGA1700 o LGA1851 requiere una motherboard acorde, igual que los AMD AM4 o AM5. También influyen el tipo de memoria (DDR4 o DDR5), el tamaño del gabinete y la conectividad que necesitás para discos M.2, USB y red. Consultanos si dudás entre dos combinaciones.',
      },
      {
        heading: 'Placas de video y refrigeración',
        body: 'Para gaming en 1080p, 1440p o tareas de render, la placa de video marca la diferencia. Verificá el largo máximo que admite tu gabinete, la potencia de la fuente y los conectores disponibles. Una buena refrigeración para CPU y un flujo de aire ordenado con coolers adicionales prolongan la vida útil de todos los componentes.',
      },
      {
        heading: 'Gabinetes, fuentes y armado seguro',
        body: 'Un gabinete con buen flujo de aire y espacio para cables facilita el armado y reduce temperaturas. La fuente debe tener potencia suficiente y certificación de eficiencia adecuada para el consumo total del equipo, especialmente si usás una placa de video dedicada. No escatimes en la fuente: es la pieza que protege al resto del hardware.',
      },
      {
        heading: 'Precios, stock y soporte técnico en Zona Sur',
        body: 'Los precios de componentes se actualizan con el dólar BCRA y el stock se sincroniza diariamente. Si estás armando una PC, mandanos tu lista y la revisamos para evitar incompatibilidades. Hacemos entregas en Lanús, Zona Sur y AMBA, y ofrecemos precios mayoristas para técnicos y cuentas B2B.',
      },
    ],
  },

  'perifericos': {
    metaDescription: 'Periféricos de PC en Lanús: mouse, teclados, mouse pads y punteros de marcas reconocidas. Precios actualizados, stock real y envíos a Zona Sur.',
    sections: [
      {
        heading: 'Mouse, teclados y accesorios para trabajar y jugar',
        body: 'La subcategoría Periféricos reúne los dispositivos que usás a diario para controlar la computadora: mouse, teclados, mouse pads y punteros. Cambiar o sumar un periférico mejora la comodidad, la precisión y la velocidad de tareas cotidianas, tanto en una oficina como en un setup de gaming o edición.',
      },
      {
        heading: 'Cómo elegir un mouse cómodo y preciso',
        body: 'Para trabajo general alcanza un mouse óptico confiable con rueda de desplazamiento; para diseño o gaming conviene revisar la sensibilidad, la tasa de reporte y el tipo de sensor. El tamaño y la forma deben acompañar tu tipo de agarre, y un modelo inalámbrico con buena autonomía despeja el escritorio sin perder respuesta.',
      },
      {
        heading: 'Teclados mecánicos, de membrana y distribución correcta',
        body: 'Los teclados de membrana son silenciosos y económicos para oficina, mientras que los mecánicos ofrecen mayor durabilidad y una pulsación más definida según el switch elegido. Verificá el layout en español para escribir con acentos y la tecla Ñ, y sumá un reposamuñecas si pasás muchas horas frente al equipo.',
      },
      {
        heading: 'Mouse pads y punteros para completar el setup',
        body: 'Un mouse pad de tela mejora el deslizamiento y protege la superficie del escritorio; los modelos grandes cubren teclado y mouse, y los de goma o base firme evitan desplazamientos. Los punteros y lápices ópticos sirven para presentaciones, pizarras interactivas y tareas de dibujo o señalamiento en pantallas grandes.',
      },
      {
        heading: 'Periféricos con stock y asesoramiento en Zona Sur',
        body: 'Renovamos stock y actualizamos los precios según la cotización del dólar BCRA. Si dudás entre dos modelos, contanos para qué equipo y uso los necesitás y te recomendamos la opción adecuada. Entregamos en Lanús, Zona Sur y AMBA, y ofrecemos precios mayoristas para empresas, oficinas y revendedores.',
      },
    ],
  },

  'monitores-accesorios': {
    metaDescription: 'Monitores y accesorios para PC en Lanús: pantallas Full HD, QHD, 4K, gaming, soportes y cables. Precio actualizado y garantía.',
    sections: [
      {
        heading: 'Monitores para trabajo, estudio y gaming',
        body: 'Esta categoría reúne monitores de distintas resoluciones y tamaños junto con accesorios como soportes, brazos articulados y cables. Un buen monitor mejora la comodidad durante jornadas largas de oficina o estudio y potencia la experiencia en gaming, edición de video y diseño gráfico.',
      },
      {
        heading: 'Resolución, tamaño y frecuencia de actualización',
        body: 'Para oficina y uso general, un Full HD de 24 pulgadas es práctico y económico. Para productividad y diseño, un QHD de 27 pulgadas ofrece más espacio visual; el 4K es ideal para edición y trabajo con detalles. Los jugadores suelen priorizar frecuencia de 144 Hz o superior y tiempos de respuesta bajos, además de compatibilidad con FreeSync o G-Sync.',
      },
      {
        heading: 'Panel IPS, VA o TN y ergonomía',
        body: 'Los paneles IPS destacan por colores y ángulos de visión amplios; los VA ofrecen mejores negros y contraste, y los TN suelen ser más económicos y rápidos. Revisá si el soporte permite regular altura e inclinación o si conviene sumar un brazo articulado para cuidar la postura y liberar espacio en el escritorio.',
      },
      {
        heading: 'Conexiones y accesorios compatibles',
        body: 'Verificá qué puertos tiene tu PC o notebook: HDMI, DisplayPort, USB-C o VGA en equipos antiguos. Si conectás dos pantallas, confirmá que la placa de video o el dock soporte la salida necesaria. Los cables de calidad y un soporte adecuado completan una configuración cómoda y duradera.',
      },
      {
        heading: 'Asesoramiento de monitores en Lanús',
        body: 'Contanos en qué ambiente vas a usar el monitor y qué equipo tenés para recomendarte tamaño, resolución y frecuencia. Los precios se actualizan según el dólar BCRA y el stock real se refleja en cada publicación. Entregamos en Lanús, Zona Sur y todo el país, con opciones mayoristas para empresas.',
      },
    ],
  },

  'cables': {
    metaDescription: 'Cables y adaptadores en Lanús: HDMI, USB-C, red, audio, alimentación y extensores para PC, notebooks y consolas. Precios actualizados.',
    sections: [
      {
        heading: 'Cables y adaptadores para conectar cualquier equipo',
        body: 'En esta subcategoría encontrás cables y adaptadores para PC, notebooks, monitores, impresoras, consolas y equipos de audio: HDMI, DisplayPort, USB, USB-C, red RJ45, audio, alimentación y extensiones. Son accesorios muchas veces decisivos para completar una instalación o resolver una conexión que no coincide.',
      },
      {
        heading: 'Video, datos y energía: elegí el cable correcto',
        body: 'Para video necesitás conocer las versiones de HDMI o DisplayPort según la resolución y frecuencia del monitor. Para datos, USB-C puede transportar energía, video y datos a la vez, pero no todos los cables tienen la misma capacidad. En alimentación revisá voltaje, polaridad y certificación antes de conectar un equipo nuevo.',
      },
      {
        heading: 'Calidad de construcción y longitud adecuada',
        body: 'Un cable con buenos conectores y blindaje reduce interferencias y cortes de señal, sobre todo en tiradas largas de HDMI, red o audio. Medí la distancia real antes de comprar y evitá forzar conectores en ángulos incómodos. Para instalaciones fijas conviene sujetar los cables con precintos o canaletas para prevenir tirones.',
      },
      {
        heading: 'Adaptadores para setups modernos',
        body: 'Los hubs y adaptadores USB-C permiten conectar monitores, discos, periféricos y redes en notebooks delgadas. Para equipos de escritorio, los adaptadores de DisplayPort a HDMI o los extensores de USB facilitan ubicar la PC lejos del escritorio. Consultanos por compatibilidad si usás equipos de marcas específicas.',
      },
      {
        heading: 'Stock permanente y compra en Lanús',
        body: 'Mantenemos cables y adaptadores de uso frecuente para entregas rápidas en Lanús y la Zona Sur. Los precios siguen la cotización del dólar BCRA y el stock se actualiza a diario. Si necesitás varios cables para una oficina o instalación, pedinos cotización mayorista por cantidad.',
      },
    ],
  },

  'conectividad-redes': {
    metaDescription: 'Redes y conectividad en Lanús: routers, access points, switches, cámaras IP, cableado y accesorios WiFi para hogares y empresas.',
    sections: [
      {
        heading: 'Routers, access points y switches para redes estables',
        body: 'La subcategoría Conectividad y Redes reúne equipamiento para armar o ampliar una red WiFi confiable: routers, access points, repetidores, switches, placas de red, cableado y accesorios. Sirve tanto para casas y departamentos como para comercios, oficinas y galpones que necesitan cobertura en varios ambientes.',
      },
      {
        heading: 'WiFi 6, cobertura y cantidad de usuarios',
        body: 'Para viviendas pequeñas un router WiFi 6 de doble banda suele ser suficiente. En casas de varias plantas, locales comerciales o espacios con muchos dispositivos conviene combinar un router con access points conectados por cable para lograr roaming y buena velocidad. Revisá la cantidad de usuarios simultáneos y la superficie a cubrir.',
      },
      {
        heading: 'Cableado estructurado y switches',
        body: 'La fibra o el cableado UTP con conectores RJ45 bien armados ofrecen más estabilidad que repetir WiFi. Un switch permite distribuir red a varias PCs, cámaras IP, impresoras y puntos de acceso. Para instalaciones más grandes, los switches administrables y PoE simplifican la alimentación de cámaras y access points.',
      },
      {
        heading: 'Seguridad y configuración de la red',
        body: 'Cambiar la contraseña por defecto, mantener el firmware actualizado, separar la red de invitados y ubicar el router en un lugar ventilado y centrado mejora la seguridad y el rendimiento. Si sumás cámaras IP, aislarlas en una red o VLAN reduce riesgos y evita que compitan con el tráfico de trabajo.',
      },
      {
        heading: 'Asesoramiento para hogares y PyMEs en Lanús',
        body: 'Contanos la distribución de tu casa o local y la cantidad de equipos para Dimensionar la solución. Ofrecemos marcas como TP-Link, Cudy, Hikvision y Ubiquiti, con stock sujeto a disponibilidad. Precios actualizados por dólar BCRA y cotizaciones mayoristas para instaladores y empresas de la Zona Sur.',
      },
    ],
  },

  'fuentes-estabilizadores': {
    metaDescription: 'Fuentes de alimentación, estabilizadores, UPS y protectores de tensión en Lanús. Protegé tu PC, notebook y equipos con calidad y garantía.',
    sections: [
      {
        heading: 'Fuentes y protección eléctrica para equipos informáticos',
        body: 'Esta categoría reúne fuentes de alimentación para PC, estabilizadores, UPS y protectores de tensión. Una alimentación estable protege placas, discos y monitores frente a variaciones de tensión frecuentes en la red eléctrica y evita apagones inesperados que pueden dañar archivos o hardware.',
      },
      {
        heading: 'Elegir la potencia y certificación de la fuente',
        body: 'La fuente debe cubrir el consumo de todos los componentes con margen suficiente, especialmente si hay placa de video dedicada. Revisá la potencia en vatios reales, los conectores PCIe/ATX y la certificación 80 Plus. Una fuente de calidad con protecciones contra sobrecarga y cortocircuito es más barata que reemplazar componentes quemados.',
      },
      {
        heading: 'Estabilizadores, UPS y protectores de tensión',
        body: 'Un estabilizador corrige variaciones lentas de tensión; un protector de tensión corta la alimentación ante picos o sobretensiones; una UPS con batería mantiene el equipo funcionando unos minutos para guardar y apagar con seguridad. Para oficinas, cajas registradoras y equipos de monitoreo, la UPS es una inversión recomendable.',
      },
      {
        heading: 'Instalación segura y buenas prácticas',
        body: 'No sobrecargues una misma toma con varios equipos de alto consumo y evitá conectores deteriorados. Ubicá la UPS en un lugar ventilado y revisá el estado de la batería con el tiempo. Si notás olor a quemado, ruidos extraños o cortes repetidos, desconectá el equipo y consultá con un técnico antes de seguir usándolo.',
      },
      {
        heading: 'Precios actualizados y stock en Lanús',
        body: 'Trabajamos con fuentes, UPS y protectores de marcas reconocidas, con stock cambiante según ingresos del depósito. Los precios se actualizan según el dólar BCRA. Hacemos entregas en Lanús, Zona Sur y AMBA, y ofrecemos precios especiales para empresas, técnicos y revendedores.',
      },
    ],
  },

  'impresion': {
    metaDescription: 'Impresión en Lanús: impresoras láser, multifunción, inyección de tinta, tintas, tóners y cartuchos originales y alternativos.',
    sections: [
      {
        heading: 'Impresoras, multifunciones e insumos en Lanús',
        body: 'La subcategoría Impresión abarca impresoras láser y de inyección de tinta, equipos multifunción, plotters y suministros como tóners, cartuchos, botellas de tinta y papel. Es una de las secciones con mayor rotación para hogares, comercios, estudios y oficinas que imprimen documentos, facturas o material gráfico a diario.',
      },
      {
        heading: 'Láser o tanque de tinta: qué conviene',
        body: 'Las impresoras láser son rápidas y económicas en blanco y negro para documentos de texto. Los equipos de tanque de tinta o EcoTank rinden mucho por costo por página a color, ideales para escuelas y comercios. Una multifunción con escáner, copia y WiFi aporta comodidad si se comparte entre varias personas.',
      },
      {
        heading: 'Insumos y cuidado de los cabezales',
        body: 'Usá tintas y tóners compatibles con tu modelo para evitar obstrucciones y pérdida de garantía. Si imprimís poco, encendé la impresora periódicamente para mantener los inyectores limpios. Guardá los cartuchos abiertos en un lugar fresco y seco, y seguí las instrucciones del fabricante al cambiarlos o realizar limpieza de cabezales.',
      },
      {
        heading: 'Impresión para comercios y oficinas',
        body: 'Para comercios que emiten comprobantes, una impresora térmica o una multifunción con alimentación automática agiliza la atención. En oficinas conviene calcular el volumen mensual de páginas para elegir equipos con tóner de alto rendimiento y menor costo por copia. También asesoramos sobre conectividad USB, red y WiFi.',
      },
      {
        heading: 'Stock, garantía y entrega en Zona Sur',
        body: 'Los precios de impresoras e insumos se actualizan con el dólar BCRA. Si un insumo aparece sin stock o como consultar precio, escribinos para confirmar disponibilidad o sugerirte una alternativa compatible. Entregamos en Lanús, Zona Sur y AMBA, con precios mayoristas para empresas y revendedores.',
      },
    ],
  },

  'tablets-accesorios': {
    metaDescription: 'Tablets y accesorios en Lanús: fundas, protectores, cargadores, soportes y equipos para estudio, trabajo y entretenimiento.',
    sections: [
      {
        heading: 'Tablets y accesorios para trabajo y entretenimiento',
        body: 'Esta categoría reúne tablets y accesorios como fundas, protectores de pantalla, cargadores, soportes y lámparas para leer o estudiar. Las tablets son prácticas para tomar notas, leer correos, ver contenido, controlar equipos o atender un punto de venta sin ocupar el espacio de una notebook.',
      },
      {
        heading: 'Elegir tablet según tamaño y uso',
        body: 'Para estudio y lectura, un modelo de 10 a 11 pulgadas suele ser cómodo y liviano. Si necesitás productividad con teclado, buscá compatibilidad con accesorios y buen soporte de aplicaciones. Para chicos o uso familiar, conviene una funda resistente y un protector de pantalla que evite golpes y rayones.',
      },
      {
        heading: 'Accesorios que prolongan la vida útil',
        body: 'Una funda con tapa plegable protege la pantalla y sirve de pie para ver videos. Los protectores de vidrio templado reducen el riesgo de rotura y los cargadores de calidad cuidan la batería. Si usás la tablet para dibujo o notas, consultá por lápices ópticos compatibles y soportes ergonómicos.',
      },
      {
        heading: 'Conectividad y almacenamiento en tablets',
        body: 'Revisá el tipo de conexión (USB-C o Lightning), la disponibilidad de WiFi o LTE y la capacidad de almacenamiento. Si guardás muchos archivos, un pendrive USB-C o un disco externo amplía el espacio. Para trabajo con archivos compartidos, verificá que la tablet soporte tu sistema de nube y correo.',
      },
      {
        heading: 'Compra con asesoramiento en Lanús',
        body: 'Si dudás entre dos modelos de tablet, contanos qué aplicaciones y tareas vas a usar y te ayudamos a elegir. Los precios se actualizan según el dólar BCRA y el stock varía con los ingresos semanales. Hacemos envíos a Lanús, Zona Sur y todo el país, con atención a empresas y revendedores.',
      },
    ],
  },

  'celulares-telefonos': {
    metaDescription: 'Celulares y teléfonos en Lanús: smartphones, accesorios, fundas, cargadores y equipos desbloqueados. Precios actualizados y garantía.',
    sections: [
      {
        heading: 'Celulares y accesorios en Lanús',
        body: 'La categoría Celulares y Teléfonos reúne teléfonos inteligentes y todos los accesorios necesarios para el día a día: fundas, protectores de pantalla, cargadores, cables, auriculares y baterías portátiles. Trabajamos con equipos nuevos y opciones para distintos presupuestos, desde uso básico hasta gama media y alta.',
      },
      {
        heading: 'Qué mirar antes de comprar un celular',
        body: 'Priorizá el almacenamiento, la memoria RAM, la duración de batería y la compatibilidad con las redes de tu operador. Si usás el teléfono para fotos, mirá la cámara; para juegos, el procesador y la pantalla. Verificá también que el equipo esté liberado y que incluya cargador o funda según lo indicado en cada publicación.',
      },
      {
        heading: 'Fundas, protectores y carga segura',
        body: 'Una funda adecuada y un vidrio templado reducen mucho el costo de una reparación por caída. Para cargar, usá cables y cargadores certificados que soporten la potencia del equipo; los modelos genéricos pueden sobrecalentar la batería. Los power banks resultan útiles para viajes y jornadas largas fuera de casa.',
      },
      {
        heading: 'Accesorios para smartphones y tablets',
        body: 'En la subcategoría de accesorios para celulares encontrás protectores, fundas, cargadores, cables y baterías portátiles. Si tenés dudas de compatibilidad, pasanos el modelo exacto del teléfono y te confirmamos qué opción corresponde. También incorporamos accesorios para tablets y equipos de uso cotidiano.',
      },
      {
        heading: 'Precios actualizados, garantía y atención local',
        body: 'Los precios se recalcularon según la cotización del dólar BCRA y el stock se mantiene sincronizado. Atendemos consultas por WhatsApp y entregamos en Lanús, Zona Sur y AMBA, además de despachar al resto del país. Consultá por precios mayoristas si necesitás varias unidades para un comercio.',
      },
    ],
  },

  'accesorios-celulares': {
    metaDescription: 'Accesorios para celulares en Lanús: fundas, protectores de pantalla, cargadores, cables, auriculares y power banks con stock y garantía.',
    sections: [
      {
        heading: 'Accesorios para celulares y tablets',
        body: 'En esta subcategoría encontrás fundas, protectores de pantalla, cargadores, cables, auriculares, power banks y soportes para celulares y tablets. Son productos de uso diario que conviene elegir con cuidado para proteger el equipo y prolongar la vida útil de la batería.',
      },
      {
        heading: 'Protección: fundas y vidrios templados',
        body: 'Las fundas de silicona, TPU o con refuerzo en esquinas absorben golpes y evitan rayones. Los protectores de vidrio templado reducen el riesgo de rotura de pantalla y se colocan fácilmente si la superficie está limpia. Si usás el teléfono para trabajar o salís mucho, combinar funda y vidrio es la inversión más rentable.',
      },
      {
        heading: 'Cargadores, cables y carga rápida',
        body: 'Elegí cargadores que coincidan con la potencia y el protocolo de carga de tu equipo: USB-C, Lightning o micro USB, con estándares PD o Quick Charge cuando corresponda. Los cables reforzados duran más en uso intensivo. Evitá cargadores de dudosa procedencia que puedan dañar la batería o el puerto de carga.',
      },
      {
        heading: 'Audio, power banks y soportes',
        body: 'Los auriculares inalámbricos y con cable son prácticos para llamadas y música; los power banks permiten recargar el teléfono varias veces en viajes o cortes de luz. Para el auto o el escritorio, los soportes y holders mantienen el equipo seguro y a mano. Consultanos por compatibilidad antes de comprar.',
      },
      {
        heading: 'Stock permanente y entregas en Lanús',
        body: 'Mantenemos los accesorios más pedidos para entrega rápida en Lanús y la Zona Sur. Los precios se actualizan según el dólar BCRA y el stock se refleja en cada publicación. Si necesitás volumen para un comercio o revendedor, pedí cotización mayorista y coordinamos la entrega.',
      },
    ],
  },

  'camaras-accesorios': {
    metaDescription: 'Cámaras y accesorios en Lanús: cámaras digitales, webcams, cámaras de seguridad, soportes y accesorios para hogar y comercio.',
    sections: [
      {
        heading: 'Cámaras digitales, webcams y seguridad en Lanús',
        body: 'La categoría Cámaras y Accesorios reúne cámaras digitales, webcams y equipamiento para videollamadas, streaming, contenido y videovigilancia. También incluye accesorios como trípodes, soportes, cables y adaptadores para instalar o mejorar una cámara en casa, oficina o comercio.',
      },
      {
        heading: 'Cámaras para estudio, trabajo y creación de contenido',
        body: 'Una webcam Full HD o 4K mejora mucho las videollamadas y la grabación de clases o transmisiones. Para grabar contenido, las cámaras digitales y las de acción ofrecen mejor estabilización y controles manuales. Revisá resolución, micrófono integrado, enfoque automático y compatibilidad con tu computadora.',
      },
      {
        heading: 'Videovigilancia para casa y comercio',
        body: 'Para monitorear un domicilio o local, las cámaras IP WiFi o PoE permiten ver la imagen desde el celular y grabar en una tarjeta microSD o en un grabador NVR. Verificá cobertura inalámbrica, visión nocturna y resistencia exterior si la instalás a la intemperie. Un buen ángulo de cámara evita puntos ciegos.',
      },
      {
        heading: 'Accesorios de instalación y soportes',
        body: 'Los soportes de pared o techo, cables de extensión y adaptadores de corriente completan la instalación. Para webcams, un trípode o brazo articulado mejora el ángulo y libera espacio en el escritorio. Antes de atornillar, confirmá el tipo de rosca y el peso máximo que soporta el soporte elegido.',
      },
      {
        heading: 'Asesoramiento y compra en Zona Sur',
        body: 'Contanos si la cámara es para videollamadas, streaming o seguridad y a qué distancia estará el equipo para recomendarte el modelo adecuado. Los precios se actualizan con el dólar BCRA. Entregamos en Lanús, Zona Sur y AMBA, y damos cotizaciones especiales a instaladores y empresas.',
      },
    ],
  },

  'camaras-digitales': {
    metaDescription: 'Cámaras digitales y webcams en Lanús: equipos para fotografía, streaming y videollamadas con accesorios y precio actualizado.',
    sections: [
      {
        heading: 'Cámaras digitales y webcams para cada necesidad',
        body: 'En esta subcategoría están las cámaras digitales compactas, cámaras de acción y webcams. Si buscás grabar videos para redes, dictar clases virtuales o tener reuniones de trabajo con mejor imagen, una webcam o cámara adecuada marca una diferencia visible frente a la cámara integrada de la notebook.',
      },
      {
        heading: 'Resolución, enfoque y calidad de imagen',
        body: 'Para videollamadas, Full HD a 30 o 60 fps es suficiente y liviano para la conexión. Si hacés streaming o grabás contenido, considerá 4K, buen enfoque automático y corrección de luz baja. La óptica y el sensor importan tanto como los megapíxeles: mirá ejemplos de imagen y opiniones del modelo.',
      },
      {
        heading: 'Audio, soporte y iluminación',
        body: 'Un micrófono integrado aceptable alcanza para reuniones, pero para contenido conviene sumar micrófono externo. Ubicá la cámara a la altura de los ojos con un trípode o brazo y sumá luz frontal suave para evitar sombras. Estos detalles simples mejoran más la imagen que cambiar de cámara.',
      },
      {
        heading: 'Conectividad y tarjetas para cámaras',
        body: 'Las webcams suelen conectarse por USB y las cámaras digitales graban en tarjetas SD o microSD. Verificá compatibilidad con tu sistema operativo y con el software que uses. Si vas a grabar mucho, comprá una tarjeta de clase y capacidad adecuadas y tené una segunda batería o cable de alimentación.',
      },
      {
        heading: 'Stock y entrega en Lanús',
        body: 'Los precios de cámaras y webcams se actualizan según la cotización del dólar BCRA. Si un modelo no está disponible, te ofrecemos alternativas de prestaciones similares. Hacemos entregas en Lanús, Zona Sur y AMBA, con atención personalizada por WhatsApp o en tienda.',
      },
    ],
  },

  'consolas-videojuegos': {
    metaDescription: 'Consolas y videojuegos en Lanús: accesorios para PlayStation, Nintendo y PC gamer, joysticks, volantes y juegos con precio actualizado.',
    sections: [
      {
        heading: 'Consolas, videojuegos y accesorios gamer',
        body: 'La categoría Consolas y Videojuegos reúne productos para armar o ampliar un setup gamer: accesorios para PlayStation, Nintendo y PC, joysticks, volantes, bases de carga y juegos. Está pensada para quienes buscan mejorar la experiencia de juego o completar un regalo con productos disponibles en Lanús.',
      },
      {
        heading: 'Accesorios para PlayStation y Nintendo',
        body: 'Los joysticks adicionales son ideales para jugar en pareja o con amigos, y los volantes aportan realismo en simuladores de conducción. También hay accesorios de protección, bases de carga y cables. Verificá la compatibilidad exacta con la versión de consola antes de comprar para evitar devoluciones innecesarias.',
      },
      {
        heading: 'Joysticks, volantes y experiencia de juego',
        body: 'Un joystick con buena respuesta y ergonomía hace diferencia en juegos de pelea, deportes y acción. Para carreras, un volante con force feedback requiere espacio y una superficie firme para fijarlo. En PC, revisá si el mando funciona por USB o Bluetooth y si es compatible con los juegos que usás.',
      },
      {
        heading: 'Cuidado de consolas y accesorios',
        body: 'Mantené la consola en un lugar ventilado, libre de polvo y alejada de fuentes de calor. Usá protectores de pantalla y fundas si transportás la consola. Para los joysticks, evitar golpes y líquidos prolonga la vida de los botones y sticks; si aparecen problemas de deriva, consultanos por opciones de reparación o reemplazo.',
      },
      {
        heading: 'Compra y entrega en Lanús',
        body: 'Los precios se actualizan con el dólar BCRA y el stock se sincroniza con las ventas del día. Consultanos por juegos y accesorios disponibles que no figuren publicados. Entregamos en Lanús, Zona Sur y AMBA, y coordinamos envíos al interior con seguimiento.',
      },
    ],
  },

  'video-juegos': {
    metaDescription: 'Videojuegos y accesorios gamer en Lanús: joysticks, volantes, fundas y productos para PlayStation, Nintendo y PC.',
    sections: [
      {
        heading: 'Videojuegos y accesorios para tu consola',
        body: 'Esta subcategoría concentra videojuegos, joysticks, volantes y accesorios gamer. Si acabás de comprar una consola o querés ampliar tu setup, acá encontrás productos para jugar con más comodidad, proteger los mandos y aprovechar mejor tus juegos favoritos.',
      },
      {
        heading: 'Elegir joysticks y mandos compatibles',
        body: 'Antes de comprar un mando, confirmá que sea compatible con tu consola o PC y con el tipo de conexión (USB, Bluetooth o inalámbrico con receptor). Un segundo joystick oficial o de calidad permite jugar multijugador local sin fricciones. Revisá gatillos, sticks y duración de batería si jugás sesiones largas.',
      },
      {
        heading: 'Volantes y simuladores de conducción',
        body: 'Los volantes con force feedback ofrecen una experiencia mucho más realista en juegos de carreras, pero necesitan una mesa firme o soporte y espacio. Verificá compatibilidad con tu consola o PC y si incluye pedales. Para quienes juegan ocasionalmente, un mando tradicional puede ser más práctico y versátil.',
      },
      {
        heading: 'Accesorios y protección',
        body: 'Las fundas y protectores ayudan a conservar mandos y consolas portátiles en buen estado. Las bases de carga mantienen los controles listos para jugar y los cables certificados evitan problemas de conexión. Guardá los juegos y tarjetas en sus estuches para evitar rayones y pérdida de datos.',
      },
      {
        heading: 'Stock actualizado y atención en Lanús',
        body: 'Consultá por WhatsApp si buscás un juego o accesorio específico que no está listado, ya que el stock gamer rota rápido. Los precios siguen la cotización del dólar BCRA. Entregamos en Lanús, Zona Sur y AMBA, y hacemos envíos al resto del país.',
      },
    ],
  },

  'electronica-audio-video': {
    metaDescription: 'Electrónica, audio y video en Lanús: televisores, parlantes, auriculares, barras de sonido y equipamiento para hogar y empresas.',
    sections: [
      {
        heading: 'Electrónica, audio y video para casa y trabajo',
        body: 'La categoría Electrónica, Audio y Video reúne televisores, equipos de sonido, auriculares, micrófonos, parlantes y accesorios. Es la sección indicada para renovar el entretenimiento del hogar, equipar una oficina o sala de reuniones o mejorar el audio de una computadora y consola.',
      },
      {
        heading: 'Televisores y calidad de imagen',
        body: 'Al elegir un televisor importan el tamaño según la distancia de visionado, la resolución (Full HD, 4K), el tipo de panel y la tasa de refresco. Para habitaciones chicas, 43 pulgadas suele ser adecuado; para living grandes, 55 o 65 pulgadas aprovechan mejor el 4K. Verificá puertos HDMI y conectividad WiFi.',
      },
      {
        heading: 'Audio para hogar, oficina y streaming',
        body: 'Las barras de sonido mejoran la experiencia de cine y juegos, mientras que los parlantes Bluetooth son prácticos para reuniones y música. Para trabajar o grabar contenido, auriculares con micrófono y micrófonos USB ofrecen mejor claridad que los integrados. Revisá potencia, conectividad y compatibilidad.',
      },
      {
        heading: 'Instalación y complementos',
        body: 'Un soporte adecuado y cables HDMI certificados completan la instalación del televisor. Para salas de reuniones, un cableado ordenado y una barra de sonido con micrófono simplifican las videollamadas. Si colgás el televisor en pared, verificá el peso y el tipo de VESA antes de comprar el soporte.',
      },
      {
        heading: 'Precios, stock y entrega en Zona Sur',
        body: 'Trabajamos con marcas reconocidas de electrónica y audio, con stock sujeto a ingresos semanales. Los precios se actualizan según el dólar BCRA. Entregamos en Lanús, Zona Sur y AMBA, y ofrecemos cotizaciones especiales para empresas que equipan oficinas o espacios comerciales.',
      },
    ],
  },

  'audio': {
    metaDescription: 'Audio en Lanús: auriculares, parlantes, barras de sonido, micrófonos y equipos para música, gaming, oficina y streaming.',
    sections: [
      {
        heading: 'Auriculares, parlantes y micrófonos en Lanús',
        body: 'La subcategoría Audio reúne auriculares con y sin cable, parlantes Bluetooth, barras de sonido, micrófonos y accesorios para música, gaming, oficina y creación de contenido. Elegir bien el audio mejora las reuniones de trabajo, el entretenimiento y la comodidad durante muchas horas de uso.',
      },
      {
        heading: 'Auriculares para trabajo, juego y música',
        body: 'Para oficina y estudio, los auriculares con micrófono y cancelación de ruido ayudan a concentrarse y escuchar claro en videollamadas. Para gaming, buscá sonido envolvente y comodidad en sesiones largas. Si escuchás música en la calle, los modelos inalámbricos con buena batería y ajuste firme son los más prácticos.',
      },
      {
        heading: 'Parlantes y barras de sonido',
        body: 'Los parlantes Bluetooth portátiles son ideales para reuniones, viajes y uso en el hogar. Las barras de sonido mejoran el audio del televisor sin ocupar espacio y algunas incluyen subwoofer. Revisá potencia, conexiones y si el modelo permite emparejar varios parlantes para ampliar el sonido en ambientes grandes.',
      },
      {
        heading: 'Micrófonos y audio para contenido',
        body: 'Si grabás videos, podcasts o transmitís, un micrófono USB o de solapa mejora la claridad respecto al micrófono de la notebook. Ubicá la fuente cerca y evitá superficies que reflejen demasiado sonido. Para reuniones grupales, un parlante con micrófono integrado facilita escuchar y hablar con claridad.',
      },
      {
        heading: 'Compra con asesoramiento y garantía',
        body: 'Contanos dónde y para qué vas a usar el equipo para recomendarte la mejor relación precio-calidad. Los precios se actualizan con el dólar BCRA y el stock se refleja en cada publicación. Entregas en Lanús, Zona Sur y AMBA, con opciones mayoristas para empresas y revendedores.',
      },
    ],
  },

  'televisores': {
    metaDescription: 'Televisores en Lanús: Smart TV Full HD, 4K y UHD de 32 a 65 pulgadas o más, con precio actualizado, garantía y entrega en Zona Sur.',
    sections: [
      {
        heading: 'Smart TV para entretenimiento en casa',
        body: 'La subcategoría Televisores reúne Smart TV de distintas pulgadas y resoluciones para living, dormitorio, oficinas y salas de espera. Los modelos actuales incluyen aplicaciones de streaming, conectividad WiFi y puertos HDMI para conectar consolas, decodificadores o computadoras.',
      },
      {
        heading: 'Pulgadas y distancia de visionado',
        body: 'Para calcular el tamaño conviene medir la distancia entre el sillón y la pared: a unos 2 metros, un televisor de 43 a 50 pulgadas resulta cómodo; a 2,5 o 3 metros, 55 o 65 pulgadas aprovechan mejor el 4K. También verificá las medidas del mueble y el espacio para el soporte o la instalación en pared.',
      },
      {
        heading: 'Resolución, panel y tasa de refresco',
        body: 'Full HD es suficiente para pantallas chicas y contenido diario; 4K UHD ofrece más detalle en tamaños grandes. Para deportes y juegos, una tasa de refresco de 60 Hz o superior y buena respuesta de movimiento mejoran la fluidez. Revisá también el brillo y los ángulos de visión del panel.',
      },
      {
        heading: 'Conectividad y accesorios',
        body: 'Contá cuántos puertos HDMI necesitás para consola, cable, barra de sonido o notebook. Verificá si tiene Bluetooth para auriculares, control por voz o compatibilidad con asistentes. Un soporte VESA adecuado y un estabilizador o protector de tensión prolongan la vida útil del televisor.',
      },
      {
        heading: 'Precios de televisores y entrega en Lanús',
        body: 'Los precios de televisores se actualizan según la cotización del dólar BCRA y el stock varía con los ingresos. Consultanos por modelos disponibles en el momento de tu compra. Entregamos en Lanús, Zona Sur y AMBA, y brindamos atención especial a empresas y revendedores.',
      },
    ],
  },
};

export function getCategorySeoContent(slug: string): CategorySeoContent | null {
  return CATEGORY_SEO_CONTENT[slug] ?? null;
}
