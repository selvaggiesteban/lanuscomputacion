---
title: "RAID no es un backup: la diferencia que le salva el negocio"
description: "RAID protege contra disco caído, no contra borrados, ransomware o incendios. Qué sí y qué no hace RAID, y cómo armar un respaldo de verdad."
pubDate: 2026-12-30
category: "Servidores y NAS"
heroImage: /blog/computacion-en-lanus/cover.webp
keywords:
  - raid no es backup
  - raid nas pyme
  - respaldo de datos
  - nas lanus
---

La frase más cara del rubro: *"tranqui, tengo RAID"*. RAID es excelente — y tampoco es un backup. Entender la diferencia entre perder un disco y perder el negocio es el primer paso.

## Qué hace RAID (y qué no)

RAID combina dos o más discos para tolerancia a fallos: si un disco muere, el sistema sigue andando y reemplazás el disco sin bajar datos. Eso es **disponibilidad**, no respaldo.

RAID **no** te protege de:

- **Borrados o modificaciones**: si alguien borra el archivo, RAID replica el borrado en todos los discos, instantáneo y perfecto.
- **Ransomware**: el cifrado se propaga por la matriz igual que los datos.
- **Robo, incendio o inundación**: todo en el mismo chasis, todo en el mismo lugar.
- **Falla de la controladora o de la fuente**: a veces se lleva puesto a todos los discos de un saque.

## La regla 3-2-1, explicada simple

1. **3 copias** de los datos importantes: original + dos respaldos.
2. En **2 medios distintos**: NAS y nube, o NAS y disco externo que rotás.
3. **1 fuera de casa**: la nube o un disco que guardás en otra sede.

Con RAID dentro del NAS + una copia externa rotada + una copia en nube, cubís todos los escenarios menos el apocalipsis zombie.

## Qué RAID conviene (spoiler: para disponibilidad)

- **RAID 1 (espejo)**: 2 discos, tolera 1 caída. Ideal para casas y PyMEs chicas.
- **RAID 5/6**: más bahías, tolera 1-2 caídas; reconstrucción lenta y stresses de lectura.
- **SHR / similar**: lo mismo con la comodidad de mezclar tamaños de disco.

Y siempre: **discos de trabajo NAS** (diseñados para estar 24/7), no de escritorio, y nunca de la misma caja que el NAS si querés que el incendio sea sobrevivible.

## Checklist de respaldo que sí sirve

1. Respaldo automático programado (NAS → nube o NAS → externo).
2. **Snapshots/versiones** en el NAS para volver atrás borrados y cifrados.
3. Prueba de restauración cada 6 meses: un backup no probado es una creencia, no un plan.
4. Documentación escrita: quién restaura, cómo y en cuánto tiempo.

## Armalo con quien te responda

En [almacenamiento](/categoria/almacenamiento) tenemos NAS y discos de trabajo; en [conectividad y redes](/categoria/conectividad-redes), lo que la red necesita para que el respaldo no tarde una eternidad. Y [nuestro servicio técnico](/blog/servicio-tecnico-de-pc-en-lanus) configura RAID, snapshots y pruebas de restauración con presupuesto cerrado.

**Resumen:** RAID es el cinto de seguridad; el backup es el airbag. Necesitás los dos.