// login.js - versión con logging y reintentos para crear users/{uid}
document.addEventListener('DOMContentLoaded', function() {
    const showLoginBtn = document.getElementById('show-login');
    const showRegisterBtn = document.getElementById('show-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');

    function toggleForm(formToShow) {
        if (formToShow === 'login') {
            loginForm.classList.add('active');
            registerForm.classList.remove('active');
            showLoginBtn.classList.add('active');
            showRegisterBtn.classList.remove('active');
        } else {
            loginForm.classList.remove('active');
            registerForm.classList.add('active');
            showLoginBtn.classList.remove('active');
            showRegisterBtn.classList.add('active');
        }
    }

    showLoginBtn && showLoginBtn.addEventListener('click', () => toggleForm('login'));
    showRegisterBtn && showRegisterBtn.addEventListener('click', () => toggleForm('register'));
    toggleForm('login');

    // No redirigimos inmediatamente en onAuthStateChanged para permitir que el flujo de registro
    // termine de guardar el documento en Firestore antes de navegar.
    auth.onAuthStateChanged(user => {
        if (user) {
            console.log('onAuthStateChanged -> user logged in', user.uid, user.email);
        }
    });

    // Helper: intenta set() con reintentos exponenciales simples
    async function setUserDocWithRetries(uid, data, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Intento ${attempt} de set users/${uid}`);
                await db.collection('users').doc(uid).set(data, { merge: true });
                console.log('Documento de usuario guardado correctamente:', uid);
                return { ok: true };
            } catch (err) {
                console.error(`Error al guardar user doc (intento ${attempt}):`, err);
                // Si es un error de permisos, no reintentamos porque no cambiará con reintentos
                if (err && err.code && typeof err.code === 'string' && err.code.toLowerCase().includes('permission')) {
                    return { ok: false, error: err };
                }
                // Backoff simple antes de reintentar
                await new Promise(res => setTimeout(res, 600 * attempt));
            }
        }
        return { ok: false, error: new Error('Máximo reintentos alcanzado') };
    }

    // Registro: crea usuario en Auth y guarda doc en Firestore (con reintentos)
    registerForm && registerForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        registerError.textContent = '';

        const nombre = document.getElementById('reg-nombre').value.trim();
        const apellido = document.getElementById('reg-apellido').value.trim();
        const celular = document.getElementById('reg-celular').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const confirmPass = document.getElementById('reg-password-confirm').value;

        if (!nombre || !apellido || !celular) {
            registerError.textContent = '⛔ Por favor, completa todos los campos.';
            return;
        }
        if (password.length < 6) {
            registerError.textContent = '⛔ La contraseña debe tener al menos 6 caracteres.';
            return;
        }
        if (password !== confirmPass) {
            registerError.textContent = '⛔ Las contraseñas no coinciden.';
            return;
        }

        try {
            console.log('Llamando a createUserWithEmailAndPassword para', email);
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            console.log('Resultado createUserWithEmailAndPassword:', userCredential);
            const user = userCredential.user;
            if (!user) {
                registerError.textContent = '⛔ Error interno: usuario no creado.';
                console.error('No se devolvió user tras createUserWithEmailAndPassword:', userCredential);
                return;
            }

            // Datos que guardaremos en Firestore
            const userData = {
                email: user.email,
                uid: user.uid,
                nombre: nombre,
                apellido: apellido,
                celular: celular,
                isSuperUser: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            // Intentar crear/actualizar doc con reintentos
            const res = await setUserDocWithRetries(user.uid, userData, 3);
            if (!res.ok) {
                console.error('No se pudo crear el documento users/{uid}:', res.error);
                registerError.textContent = '⛔ Error al guardar datos en Firestore. Revisa la consola (permisos/reglas).';
                return;
            }

            console.log('Registro completo, redirigiendo a index.html');
            alert('✅ ¡Registro exitoso! Serás redirigido al catálogo.');
            window.location.href = 'index.html';

        } catch (error) {
            console.error("Error en registro de Auth: ", error);
            if (error.code === 'auth/email-already-in-use') {
                registerError.textContent = '⛔ El correo electrónico ya está en uso.';
            } else {
                registerError.textContent = `⛔ ${error.message || error}`;
            }
        }
    });

    // Login: inicio de sesión normal
    loginForm && loginForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        loginError.textContent = '';
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            await auth.signInWithEmailAndPassword(email, password);
            console.log('Inicio de sesión OK:', email);
            alert('✅ ¡Bienvenido! Serás redirigido al catálogo.');
            window.location.href = 'index.html';
        } catch (error) {
            console.error("Error en inicio de sesión: ", error);
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                loginError.textContent = '⛔ Correo o contraseña incorrectos.';
            } else {
                loginError.textContent = `⛔ ${error.message || error}`;
            }
        }
    });
});