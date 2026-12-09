# Guion de la demo (para Marco)

Antes de presentar: `python preparar_demo.py` (deja la base limpia) y luego `python app.py`.
En la pantalla de entrada, clic en el usuario. Todas las horas se escriben en UTC.

1. **Marco** > Reservaciones > Nueva reserva: Reactor CL-01, 07/12/2026 15:00 a 17:00. Solicitar.
2. Otra reserva: Reactor CL-01, 07/12/2026 18:00 a 19:00. Solicitar. Señalar la hora de la sede bajo la UTC.
3. Cerrar sesión. **Responsable Chile** > Reservaciones: **Confirmar** la de las 15:00.
4. En la de las 18:00: **Rechazar**, motivo "Equipo en calibración".
5. Cerrar sesión. **Marco** > Simulación: reserva #3, C0=100, r=10, t=2. Calcular (da 121.00). Mostrar "Ejecuciones guardadas".
6. Cerrar sesión. **Responsable Chile** > Uso efectivo > Registrar uso: reserva #3.
   - Primero con 01/01/2027 10:00 a 11:00: debe rechazarlo por fecha futura.
   - Luego con 07/12/2026 15:00 a 17:00: registra 2 h.
7. Reportes: Chile aparece con 1 uso y 2.00 horas.
