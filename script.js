// Espera a que todo el HTML esté cargado
document.addEventListener('DOMContentLoaded', function() {

    const currentPage = document.body.dataset.page || 'index';
    console.log(`Cargando página: ${currentPage}`);

    const modalOverlay = document.getElementById('modal-overlay');
    const modalContent = document.getElementById('modal-content');
    const closeModalBtn = document.getElementById('modal-close');
    let BD_PRODUCTOS_LIVE = [];
    let todasLasTarjetas = [];
    const checkboxes = document.querySelectorAll('#filtro-marcas input[type="checkbox"]');

    const loginLink = document.getElementById('login-link');
    const logoutLink = document.getElementById('logout-link');
    const adminLink = document.getElementById('admin-link');
    const ofertasLink = document.getElementById('ofertas-link');

    auth.onAuthStateChanged(async (user) => {
        if (user) {
            loginLink && (loginLink.style.display = 'none');
            logoutLink && (logoutLink.style.display = 'inline-flex');
            ofertasLink && (ofertasLink.style.display = 'inline-flex');

            try {
                const userDoc = await db.collection('users').doc(user.uid).get();
                if (userDoc.exists && userDoc.data().isSuperUser === true) {
                    adminLink && (adminLink.style.display = 'inline-flex');
                } else {
                    adminLink && (adminLink.style.display = 'none');
                }
            } catch (error) {
                console.error("Error al verificar rol de usuario:", error);
                adminLink && (adminLink.style.display = 'none');
            }
        } else {
            loginLink && (loginLink.style.display = 'inline-flex');
            logoutLink && (logoutLink.style.display = 'none');
            adminLink && (adminLink.style.display = 'none');
            ofertasLink && (ofertasLink.style.display = 'none');
        }
    });

    logoutLink && logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('¿Seguro que quieres cerrar sesión?')) {
            auth.signOut();
        }
    });

    function cargarProductos() {
        db.collection("products").orderBy("nombre")
          .onSnapshot((snapshot) => {
            BD_PRODUCTOS_LIVE = [];
            snapshot.forEach((doc) => {
                BD_PRODUCTOS_LIVE.push({ ...doc.data(), id_firebase: doc.id });
            });
            renderizarProductos();
            configurarFiltros();
        }, (error) => {
            console.error("¡Error al cargar productos desde Firebase!", error);
        });
    }

    function getNumericPrice(producto) {
        if (producto && (producto.precioNumber !== undefined && producto.precioNumber !== null)) {
            return Number(producto.precioNumber);
        }
        const texto = producto && producto.precio ? String(producto.precio) : '';
        if (!texto) return null;
        let s = texto.replace(/Bs/gi, '').replace(/\s/g, '');
        s = s.replace(/\./g, '');
        s = s.replace(',', '.');
        const n = parseFloat(s);
        return isNaN(n) ? null : n;
    }

    function formatBs(value) {
        try {
            return `Bs ${Number(value).toLocaleString('es-ES')}`;
        } catch (e) {
            return `Bs ${value}`;
        }
    }

    // Nuevo helper: devuelve la cadena de precio que se muestra según page
    function getDisplayPrice(producto) {
        const precioNum = getNumericPrice(producto);
        if (currentPage === 'ofertas') {
            if (producto.precio && String(producto.precio).trim() !== '') {
                return producto.precio;
            }
            return precioNum !== null ? formatBs(precioNum) : (producto.precio || '');
        } else {
            // en index u otras páginas aplicamos +19% y redondeo hacia arriba
            if (precioNum !== null) {
                const calculado = Math.ceil(precioNum * 1.19);
                return formatBs(calculado);
            }
            return producto.precio || '';
        }
    }

    function renderizarProductos() {
        document.querySelectorAll('.contenedor-tarjetas').forEach(c => c.innerHTML = '');
        if (BD_PRODUCTOS_LIVE.length === 0) return;

        BD_PRODUCTOS_LIVE.forEach(producto => {
            const seccionContenedor = document.querySelector(`#${producto.seccion} .contenedor-tarjetas`);
            if (!seccionContenedor) return;

            const caracteristicasHTML = (producto.caracteristicas || []).map(c => `<li>${c}</li>`).join('');

            const precioFinalString = getDisplayPrice(producto);

            const subtituloHTML = `<p class="tarjeta-subtitulo">${currentPage === 'ofertas' ? 'Precio Oferta' : (producto.subtitulo || '')}</p>`;

            const tarjeta = document.createElement('div');
            tarjeta.className = 'tarjeta';
            tarjeta.dataset.marca = (producto.marca || '').toLowerCase();

            tarjeta.innerHTML = `
                <img src="${(producto.imagenes && producto.imagenes[0]) || 'img/placeholder.jpg'}" alt="${producto.nombre}" class="tarjeta-imagen-principal">
                <div class="tarjeta-contenido">
                    <h3 class="tarjeta-titulo">${producto.nombre}</h3>
                    <p class="tarjeta-marca">${producto.marca}</p>
                    ${subtituloHTML}
                    <ul class="tarjeta-caracteristicas">${caracteristicasHTML}</ul>
                    <p class="tarjeta-precio">${precioFinalString}</p>
                    <a href="${crearLinkWhatsApp(producto)}" target="_blank" aria-label="WhatsApp" class="whatsapp-btn">
                        <i class="fab fa-whatsapp"></i> Consultar
                    </a>
                </div>
            `;

            tarjeta.addEventListener('click', (e) => {
                if (e.target.closest('a')) return;
                abrirModalConProducto(producto);
            });

            seccionContenedor.appendChild(tarjeta);
        });

        todasLasTarjetas = document.querySelectorAll('.tarjeta');
    }

    function abrirModalConProducto(producto) {
        modalContent.innerHTML = '';

        const precioModal = getDisplayPrice(producto);
        const subtituloModal = currentPage === 'ofertas' ? 'Precio Oferta' : (producto.subtitulo || '');

        const imagenes = producto.imagenes || [];
        const slidesHTML = imagenes.map(img => `<img src="${img}" alt="Vista de ${producto.nombre}" class="carousel-slide">`).join('');
        const carouselHTML = `
            <div class="carousel">
                <div class="carousel-track">${slidesHTML || '<img src="img/placeholder.jpg" class="carousel-slide">'}</div>
                <button class="carousel-btn prev" aria-label="Imagen anterior">&lt;</button>
                <button class="carousel-btn next" aria-label="Siguiente imagen">&gt;</button>
            </div>
        `;

        const caracteristicasHTML = (producto.caracteristicas || []).map(c => `<li>${c}</li>`).join('');
        const contenidoHTML = document.createElement('div');
        contenidoHTML.className = 'tarjeta-contenido';

        contenidoHTML.innerHTML = `
            <h3 class="tarjeta-titulo">${producto.nombre}</h3>
            <p class="tarjeta-marca">${producto.marca}</p>
            <p class="tarjeta-subtitulo">${subtituloModal}</p>
            <p class="tarjeta-precio">${precioModal}</p>
            <ul class="tarjeta-caracteristicas">${caracteristicasHTML}</ul>
            <a href="${crearLinkWhatsApp(producto)}" target="_blank" aria-label="WhatsApp" class="whatsapp-btn">
                <i class="fab fa-whatsapp"></i> Consultar
            </a>
        `;

        modalContent.innerHTML = carouselHTML;
        modalContent.appendChild(contenidoHTML);

        const carouselEnModal = modalContent.querySelector('.carousel');
        if (carouselEnModal) inicializarCarousel(carouselEnModal);

        document.body.classList.add('modal-abierto');
        modalOverlay.classList.add('visible');
    }

    function cerrarModal() {
        document.body.classList.remove('modal-abierto');
        modalOverlay.classList.remove('visible');
    }

    closeModalBtn && closeModalBtn.addEventListener('click', cerrarModal);
    modalOverlay && modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) cerrarModal(); });

    function inicializarCarousel(carouselContainer){const track=carouselContainer.querySelector(".carousel-track");if(!track)return;const slides=Array.from(track.children),nextButton=carouselContainer.querySelector(".carousel-btn.next"),prevButton=carouselContainer.querySelector(".carousel-btn.prev");if(slides.length<=1){nextButton&&(nextButton.style.display="none"),prevButton&&(prevButton.style.display="none");return}let currentIndex=0;const moveToSlide=targetIndex=>{if(!slides[0]) return; const slideWidth=slides[0].getBoundingClientRect().width;track.style.transform=`translateX(-${slideWidth*targetIndex}px)`,currentIndex=targetIndex};nextButton.addEventListener("click",e=>{e.stopPropagation(),moveToSlide((currentIndex+1)%slides.length)}),prevButton.addEventListener("click",e=>{e.stopPropagation(),moveToSlide((currentIndex-1+slides.length)%slides.length)}),window.addEventListener("resize",()=>moveToSlide(currentIndex)),moveToSlide(0)}

    // Modificación: incluir precio en el mensaje de WhatsApp
    function crearLinkWhatsApp(producto) {
        const numero = '59169868000';
        const caracteristicasTexto = (producto.caracteristicas || []).map(c => `- ${c}`).join('\n');
        const precioVisible = getDisplayPrice(producto) || '(precio no disponible)';
        const mensajeTexto = `Hola, estoy interesado en este producto:\n\n${producto.nombre}\nPrecio: ${precioVisible}\n\nCaracterísticas:\n${caracteristicasTexto}`;
        const mensaje = encodeURIComponent(mensajeTexto);
        return `https://api.whatsapp.com/send?phone=${numero}&text=${mensaje}`;
    }

    cargarProductos();

    function configurarFiltros() {
        todasLasTarjetas = document.querySelectorAll('.tarjeta');
        checkboxes.forEach(c => {
            c.removeEventListener("change", filtrarTarjetas);
            c.addEventListener("change", filtrarTarjetas);
        });
    }

    function filtrarTarjetas() {
        const marcasSeleccionadas = Array.from(checkboxes).filter(c => c.checked).map(c => c.value);
        todasLasTarjetas.forEach(tarjeta => {
            const marcaDeLaTarjeta = tarjeta.dataset.marca;
            const deberiaMostrar = marcasSeleccionadas.length === 0 || marcasSeleccionadas.includes(marcaDeLaTarjeta);
            tarjeta.classList.toggle('oculto', !deberiaMostrar);
        });
        const todasLasSecciones = document.querySelectorAll('.seccion-equipos');
        todasLasSecciones.forEach(seccion => {
            const tarjetasVisiblesEnSeccion = seccion.querySelector('.tarjeta:not(.oculto)');
            seccion.style.display = tarjetasVisiblesEnSeccion ? 'block' : 'none';
        });
    }

    const btnMenu = document.getElementById("btn-menu"),
        navLateral = document.getElementById("menu-lateral");
    btnMenu && btnMenu.addEventListener("click", () => navLateral && navLateral.classList.toggle("expanded"));
});