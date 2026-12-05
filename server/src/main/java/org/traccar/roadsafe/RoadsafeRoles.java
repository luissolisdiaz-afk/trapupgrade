/*
 * Copyright 2026 Roadsafe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
package org.traccar.roadsafe;

import org.traccar.model.User;

import java.util.List;

/**
 * Operación de empresa (Control Flota dentro de Traccar).
 *
 * <ul>
 * <li>Gerente: usuario con algún módulo {@code modulo.*} activo (solo un administrador los activa) y
 * límite de usuarios mayor que cero, para crear a su equipo.</li>
 * <li>Supervisor y conductor: usuarios administrados por el gerente, con el atributo {@code roadsafe.rol}.
 * Usan los módulos de su gerente.</li>
 * </ul>
 */
public final class RoadsafeRoles {

    public static final String ROLE_KEY = "roadsafe.rol";
    public static final String MODULE_PREFIX = "modulo.";
    public static final String COMPANY_KEY = "modulo.empresa";

    public static final String ADMIN = "admin";
    public static final String MANAGER = "gerente";
    public static final String SUPERVISOR = "supervisor";
    public static final String DRIVER = "conductor";

    public static final String CHECKLISTS = "checklists";
    public static final String MAINTENANCE = "mantenciones";
    public static final String DOCUMENTS = "documentos";
    public static final String EXPENSES = "gastos";
    public static final String DRIVERS = "conductores";
    public static final String POWER_BI = "powerbi";
    public static final String EXTERNAL_GPS = "gpsExterno";

    public static final List<String> MODULES = List.of(
            CHECKLISTS, MAINTENANCE, DOCUMENTS, EXPENSES, DRIVERS, POWER_BI, EXTERNAL_GPS);

    private RoadsafeRoles() {
    }

    /** Roles que el gerente puede dar a su equipo (vacío = usuario normal). */
    public static boolean isTeamRole(Object value) {
        return SUPERVISOR.equals(value) || DRIVER.equals(value);
    }

    public static boolean hasModule(User user, String module) {
        Object value = user.getAttributes().get(MODULE_PREFIX + module);
        return Boolean.TRUE.equals(value) || "true".equals(value);
    }

    public static boolean hasAnyModule(User user) {
        return MODULES.stream().anyMatch(module -> hasModule(user, module));
    }

}
