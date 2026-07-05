# Mi Lugar Seguro 🤍

Red social anónima de apoyo emocional. Los usuarios pueden compartir problemas
de vida, dudas o inquietudes de forma anónima, comentar con empatía, reaccionar
a publicaciones, y contar con el acompañamiento de psicólogos verificados,
todo bajo la supervisión de un equipo de moderación.

## Roles

| Rol | Puede |
|---|---|
| **Usuario anónimo** | Publicar, comentar, reaccionar, eliminar comentarios de sus propias publicaciones |
| **Psicólogo/a** | Igual que el anónimo, pero se muestra con su nombre real y sus comentarios se destacan como prioritarios |
| **Moderador/a** | Publicar, sancionar/eliminar usuarios, eliminar cualquier publicación o comentario |

## Stack

- **Frontend:** HTML + CSS + JavaScript puro (sin frameworks ni build step), servido como archivos estáticos por Express.
- **Backend:** Node.js + Express + JWT.
- **Base de datos:** MongoDB (Mongoose).
- **Servidor web:** Apache (httpd) como proxy inverso hacia Node.js.

## Estructura del proyecto

```
mi_lugar_seguro/
├── index.js                  # Servidor Express
├── package.json
├── .env.example               # Plantilla de variables de entorno
├── mi_lugar_seguro.conf        # Configuración de Apache (VirtualHost)
├── config/db.js                # Conexión a MongoDB
├── middleware/
│   ├── auth.js                 # Verificación de JWT
│   └── roles.js                # Restricción por rol / sanciones
├── models/
│   ├── Usuario.js
│   ├── Publicacion.js
│   └── Comentario.js
├── routes/
│   ├── authRoutes.js           # /api/auth
│   ├── publicacionRoutes.js    # /api/publicaciones
│   ├── comentarioRoutes.js     # /api/comentarios
│   └── adminRoutes.js          # /api/admin (solo moderador)
├── utils/generarAlias.js       # Genera el alias "Anónimo-####"
└── public/                     # Todo el frontend
    ├── index.html               # Login / registro
    ├── muro.html                 # Panel de anónimo / psicólogo
    ├── panel-moderador.html      # Panel del moderador
    ├── css/estilo.css
    ├── js/ (api.js, sesion.js, muro.js, panel-moderador.js)
    └── img/logo.png
```

## Despliegue en Rocky Linux 8 (IP 192.168.0.104)

Estos pasos asumen que **Node.js, MongoDB y Apache ya están instalados y
configurados** en el servidor, tal como mencionas.

### 1. Sube el proyecto a GitHub

Desde tu computadora, dentro de la carpeta `mi_lugar_seguro`:

```bash
git init
git add .
git commit -m "Primera versión de Mi Lugar Seguro"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/mi-lugar-seguro.git
git push -u origin main
```

> El `.gitignore` ya excluye `node_modules/` y `.env`, así que no subirás
> archivos innecesarios ni tus claves secretas.

### 2. Clona el repositorio en Rocky Linux

```bash
cd /var/www          # o la ruta donde prefieras alojar el proyecto
git clone https://github.com/TU_USUARIO/mi-lugar-seguro.git
cd mi-lugar-seguro
```

### 3. Instala las dependencias y configura el entorno

```bash
npm install
cp .env.example .env
nano .env            # ajusta MONGO_URL, JWT_SECRET, PORT si es necesario
```

Verifica que MongoDB esté corriendo:

```bash
sudo systemctl status mongod
```

### 4. Prueba que el servidor Node arranque

```bash
npm start
```

Deberías ver:

```
✅ Conectado a MongoDB: mongodb://127.0.0.1:27017/mi_lugar_seguro
🌱 Mi Lugar Seguro corriendo en el puerto 3000
```

Detén el proceso (Ctrl+C) una vez confirmado, y en su lugar déjalo correr con
un gestor de procesos como **pm2** para que siga activo aunque cierres la sesión SSH:

```bash
npm install -g pm2
pm2 start index.js --name mi-lugar-seguro
pm2 save
pm2 startup      # sigue las instrucciones que te muestre
```

### 5. Configura Apache como proxy inverso

Copia el archivo de configuración incluido:

```bash
sudo cp mi_lugar_seguro.conf /etc/httpd/conf.d/mi_lugar_seguro.conf
```

Verifica que los módulos de proxy estén habilitados:

```bash
httpd -M | grep proxy
```

Si no aparecen `proxy_module` y `proxy_http_module`, revisa que en
`/etc/httpd/conf.modules.d/00-proxy.conf` estén descomentadas las líneas:

```
LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_http_module modules/mod_proxy_http.so
```

Si usas SELinux (habitual en Rocky Linux) permite que Apache haga conexiones de red salientes:

```bash
sudo setsebool -P httpd_can_network_connect 1
```

Reinicia Apache y abre el puerto 80 en el firewall si aún no lo has hecho:

```bash
sudo systemctl restart httpd
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --reload
```

### 6. Verifica

Abre en el navegador:

```
http://192.168.0.104/
```

Deberías ver la pantalla de inicio de sesión / registro de **Mi Lugar Seguro**.

### Actualizar el proyecto más adelante

Cuando hagas cambios y los subas a GitHub, en el servidor solo necesitas:

```bash
cd /var/www/mi-lugar-seguro
git pull
npm install          # solo si cambiaron las dependencias
pm2 restart mi-lugar-seguro
```

## Notas sobre el rol de Moderador

Por pedido del proyecto, el registro de moderador está disponible desde el
mismo formulario público (marcado como "Equipo administrador del sitio"). Si
prefieres restringir quién puede crear cuentas de moderador, lo más sencillo
es, una vez desplegado, crear manualmente las cuentas necesarias y luego
retirar esa opción del formulario en `public/index.html` y `routes/authRoutes.js`.
