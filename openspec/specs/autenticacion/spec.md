# autenticacion Specification

## Purpose

Permite que una persona cree una cuenta con usuario y contraseña, inicie y cierre sesión, y que la aplicación sepa en cada request quién es y con qué rol.

## Requirements

### Requirement: Registro con usuario y contraseña

El sistema SHALL permitir registrarse con un nombre de usuario de 3 a 20 caracteres (letras, números y guión bajo) y una contraseña de 8 a 72 caracteres, sin reglas de composición. Toda cuenta nueva MUST tener el rol `USER`.

#### Scenario: Registro exitoso

- **WHEN** alguien se registra con `juan_99` y una contraseña de 8 caracteres o más
- **THEN** se crea la cuenta con rol `USER`, la respuesta es 201 y la sesión queda iniciada

#### Scenario: Datos inválidos

- **WHEN** alguien se registra con un usuario de 2 caracteres, con caracteres fuera de los permitidos o con una contraseña de menos de 8
- **THEN** la respuesta es 400 con un mensaje por cada campo inválido y no se crea la cuenta

#### Scenario: Intento de elegir el rol

- **WHEN** el pedido de registro incluye un campo `role` con valor `ADMIN`
- **THEN** el pedido se rechaza con 400 y no se crea ninguna cuenta

### Requirement: Nombres de usuario únicos sin distinguir mayúsculas

El nombre de usuario SHALL ser único sin distinguir mayúsculas de minúsculas y MUST guardarse en minúsculas.

#### Scenario: Usuario ya tomado

- **WHEN** existe `juan` y alguien intenta registrarse como `Juan`
- **THEN** la respuesta es 409 y no se crea la cuenta

### Requirement: Contraseñas nunca en texto plano

La contraseña SHALL guardarse solo como hash con un algoritmo diseñado para contraseñas. El hash MUST NOT aparecer en ninguna respuesta de la API.

#### Scenario: Respuestas sin datos sensibles

- **WHEN** se registra una cuenta o se consulta el usuario actual
- **THEN** la respuesta incluye id, usuario y rol, y no incluye la contraseña ni su hash

### Requirement: Inicio de sesión

El sistema SHALL iniciar sesión con usuario (sin distinguir mayúsculas) y contraseña. Ante credenciales incorrectas, MUST responder igual, y en un tiempo comparable, tanto si el usuario no existe como si la contraseña es incorrecta.

#### Scenario: Credenciales correctas

- **WHEN** alguien ingresa `JUAN_99` con la contraseña correcta de `juan_99`
- **THEN** la respuesta es 200 con el usuario y su rol, y la sesión queda iniciada

#### Scenario: Credenciales incorrectas

- **WHEN** alguien ingresa un usuario inexistente, o uno existente con la contraseña incorrecta
- **THEN** la respuesta es 401 con el mismo mensaje en los dos casos y no se inicia sesión

#### Scenario: Demasiados intentos

- **WHEN** desde un mismo origen se hacen más de 5 intentos de inicio de sesión en un minuto
- **THEN** los siguientes intentos reciben 429 hasta que pase el minuto

### Requirement: Sesión en cookie httpOnly

La sesión SHALL viajar en una cookie httpOnly con `SameSite=Lax`, válida por 7 días, marcada `Secure` en producción. El token MUST NOT viajar en el cuerpo de las respuestas.

#### Scenario: Cookie de sesión

- **WHEN** un registro o inicio de sesión es exitoso
- **THEN** la respuesta incluye `Set-Cookie` con la sesión, `HttpOnly`, `SameSite=Lax` y una duración de 7 días

#### Scenario: Sesión vencida o alterada

- **WHEN** un request trae una cookie de sesión vencida, mal firmada o modificada
- **THEN** se trata como un request sin sesión

### Requirement: Cierre de sesión

El sistema SHALL cerrar la sesión borrando la cookie.

#### Scenario: Salir

- **WHEN** un usuario con sesión cierra sesión
- **THEN** la respuesta es 204 y borra la cookie, y los requests siguientes se tratan como sin sesión

### Requirement: Usuario actual

El sistema SHALL informar quién tiene la sesión iniciada, con datos leídos de la base en ese momento.

#### Scenario: Con sesión

- **WHEN** un usuario con sesión consulta el usuario actual
- **THEN** la respuesta es 200 con su id, usuario y rol actuales

#### Scenario: Cuenta borrada

- **WHEN** la cuenta de una sesión todavía vigente se borró de la base
- **THEN** la consulta responde 401

### Requirement: Pantallas de registro e inicio de sesión

El frontend SHALL ofrecer pantallas de registro e inicio de sesión que validen los datos antes de enviarlos y muestren los errores del servidor. Con la sesión iniciada, MUST mostrar el usuario actual y una forma de salir.

Las dos pantallas MUST respetar un destino de vuelta (`?next=`), solo si es una ruta de este sitio. El enlace que pasa de una pantalla a la otra lo conserva.

#### Scenario: Validación en el formulario

- **WHEN** alguien escribe un usuario de 2 caracteres en el registro
- **THEN** se muestra el error en el campo y no se envía el pedido

#### Scenario: Usuario tomado desde el servidor

- **WHEN** el servidor responde que el usuario ya existe
- **THEN** el formulario muestra ese error en el campo usuario

#### Scenario: Ingreso exitoso

- **WHEN** alguien inicia sesión correctamente sin un destino de vuelta
- **THEN** se lo lleva a la página inicial y el encabezado muestra su usuario y el botón para salir

#### Scenario: Ingreso con destino de vuelta

- **WHEN** alguien inicia sesión correctamente desde `/ingresar?next=/juegos/<id>`
- **THEN** se lo lleva al detalle de ese juego

#### Scenario: Registro con destino de vuelta

- **WHEN** alguien pasa de `/ingresar?next=/juegos/<id>` a la pantalla de registro y se registra
- **THEN** se lo lleva al detalle de ese juego

#### Scenario: Destino externo

- **WHEN** el destino de vuelta apunta a otro sitio, como `//ejemplo.com`
- **THEN** se lo lleva a la página inicial
