# Portal del estudiante · MED1022

Sitio estático para que cada estudiante de Métodos de Diagnóstico Clínico revise sus notas de talleres, su informe de la segunda evaluación, deje preguntas y vea el sorteo de temas del examen.

**Privacidad.** Este repositorio no contiene datos legibles. Cada archivo de `data/` está cifrado con AES-GCM usando una clave derivada (PBKDF2-SHA256) del RUT y de una contraseña personal; el nombre del archivo también depende de ambos. Los enunciados en PDF de `formas/` están cifrados con claves que solo se encuentran dentro de los archivos de cada estudiante. El descifrado ocurre en el navegador; nada se envía a un servidor, salvo el mensaje del recuadro de preguntas.

Los archivos se generan con un script privado que no forma parte de este repositorio.
