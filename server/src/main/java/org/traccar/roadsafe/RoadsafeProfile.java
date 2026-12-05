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

import java.util.List;

/**
 * Lo que un usuario puede hacer en la operación de empresa.
 *
 * @param role admin, gerente, supervisor, conductor o null (cliente sin módulos, p. ej. particular)
 * @param companyId usuario gerente dueño de la empresa (0 si no hay)
 * @param company nombre de la empresa
 * @param modules módulos activos de la empresa
 */
public record RoadsafeProfile(String role, long companyId, String company, List<String> modules) {

    public boolean hasModule(String module) {
        return modules.contains(module);
    }

    public boolean isManagement() {
        return RoadsafeRoles.ADMIN.equals(role) || RoadsafeRoles.MANAGER.equals(role)
                || RoadsafeRoles.SUPERVISOR.equals(role);
    }

}
