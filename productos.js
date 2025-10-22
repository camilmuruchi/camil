// BD local de respaldo (sólo para importación inicial)
const BD_PRODUCTOS = [
  {
    id: 'asus-vivobook-e150ga',
    seccion: 'i3-r3',
    marca: 'asus',
    nombre: 'ASUS VivoBook E150GA',
    precio: 'Bs 5.973',
    subtitulo: 'Precio con factura',
    imagenes: [
      'img/ASUS VivoBook E150GA/ASUS VivoBook E150GA-1.jpg',
      'img/ASUS VivoBook E150GA/ASUS VivoBook E150GA-2.jpg',
      'img/ASUS VivoBook E150GA/ASUS VivoBook E150GA-3.jpg'
    ],
    caracteristicas: [
      'Procesador Intel Core i3-N305',
      'Memoria RAM 8 GB DDR4',
      'Unidad SSD de 256 GB',
      'Pantalla 15.6" Full HD',
      'Windows 11 Home (licencia)',
      'Color: Negro elegante',
      'Teclado: Español'
    ]
  }
];

async function importarProductosAFirebase() {
    if (!db) {
        console.error("Firebase (db) no está definido. Asegúrate de que firebase-config.js se carga ANTES que productos.js");
        alert("Error: Firebase no está conectado. Revisa la consola.");
        return;
    }

    if (!confirm(`¿Estás seguro de que quieres importar ${BD_PRODUCTOS.length} productos a la base de datos? Esto puede duplicar productos si ya existen.`)) {
        console.log("Importación cancelada.");
        return;
    }

    console.log("Iniciando importación...");
    let contador = 0;
    const batch = db.batch();

    BD_PRODUCTOS.forEach(producto => {
        const docRef = db.collection("products").doc();
        const { id, ...productoParaFirebase } = producto;
        batch.set(docRef, productoParaFirebase);
        contador++;
    });

    try {
        await batch.commit();
        alert(`✅ ¡Éxito! Se importaron ${contador} productos a Firebase.`);
        console.log(`¡Éxito! Se importaron ${contador} productos.`);
    } catch (error) {
        console.error("Error durante la importación: ", error);
        alert("Error al importar. Revisa la consola (F12).");
    }
}