# Tareas

- [x] Instalar @gradio/client y comprobar el endpoint /generate_video.
- [x] Conectar el botón con el Space usando la imagen subida o el avatar provisional por defecto.
- [x] Mostrar progreso, reproducir el MP4 resultante y permitir descargarlo.
- [x] Añadir pruebas de parámetros, extracción de URL y descarga segura.
- [x] Evitar mostrar éxito y gastar el crédito cuando Hugging Face rechaza el archivo generado.
- [x] Probar el flujo real en la vista previa: el Space devuelve una URL MP4 y aparece el resultado.
- [ ] Confirmar reproducción y descarga reales: bloqueado por Hugging Face, que devuelve 403 «File not allowed» para el MP4 generado; requiere que el Space permita servir sus archivos de salida.
- [ ] Sustituir la mascota provisional por el avatar de @Carlos_Loko si el usuario adjunta la imagen.
