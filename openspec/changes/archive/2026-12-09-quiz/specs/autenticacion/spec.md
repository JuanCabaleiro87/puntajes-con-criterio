# Spec Delta

## MODIFIED Requirements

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
