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

import org.traccar.model.ManagedUser;
import org.traccar.model.Permission;
import org.traccar.model.User;
import org.traccar.storage.Storage;
import org.traccar.storage.StorageException;
import org.traccar.storage.query.Columns;
import org.traccar.storage.query.Condition;
import org.traccar.storage.query.Request;

import jakarta.inject.Inject;
import java.util.List;

/** Calcula el rol y los módulos de cada usuario en la operación de empresa. */
public class RoadsafeService {

    private final Storage storage;

    @Inject
    public RoadsafeService(Storage storage) {
        this.storage = storage;
    }

    private User getUser(long userId) throws StorageException {
        return storage.getObject(User.class, new Request(new Columns.All(), new Condition.Equals("id", userId)));
    }

    private static List<String> modulesOf(User user) {
        return RoadsafeRoles.MODULES.stream().filter(module -> RoadsafeRoles.hasModule(user, module)).toList();
    }

    private static String companyName(User owner) {
        String name = owner.getString(RoadsafeRoles.COMPANY_KEY);
        return name != null && !name.isBlank() ? name.trim() : owner.getName();
    }

    /** Gerente que administra a este usuario y tiene módulos activos. */
    private User findCompanyOwner(long userId) throws StorageException {
        var permissions = storage.getPermissions(List.of(new Permission(User.class, 0, ManagedUser.class, userId)));
        for (Permission permission : permissions) {
            User owner = getUser(permission.getOwnerId());
            if (owner != null && !owner.getDisabled() && RoadsafeRoles.hasAnyModule(owner)) {
                return owner;
            }
        }
        return null;
    }

    public RoadsafeProfile getProfile(long userId) throws StorageException {
        User user = userId > 0 ? getUser(userId) : null;
        if (user == null) {
            return new RoadsafeProfile(null, 0, null, List.of());
        }
        if (user.getAdministrator()) {
            return new RoadsafeProfile(RoadsafeRoles.ADMIN, user.getId(), companyName(user), RoadsafeRoles.MODULES);
        }
        String role = user.getString(RoadsafeRoles.ROLE_KEY);
        if (RoadsafeRoles.isTeamRole(role)) {
            User owner = findCompanyOwner(userId);
            if (owner != null) {
                return new RoadsafeProfile(role, owner.getId(), companyName(owner), modulesOf(owner));
            }
        } else if (RoadsafeRoles.hasAnyModule(user)) {
            return new RoadsafeProfile(RoadsafeRoles.MANAGER, user.getId(), companyName(user), modulesOf(user));
        }
        return new RoadsafeProfile(null, 0, null, List.of());
    }

    /** Exige que la empresa del usuario tenga el módulo activo. */
    public RoadsafeProfile checkModule(long userId, String module) throws StorageException {
        RoadsafeProfile profile = getProfile(userId);
        if (!profile.hasModule(module)) {
            throw new SecurityException("Module not enabled");
        }
        return profile;
    }

    /** Exige gerente, supervisor o administrador (el conductor no administra). */
    public RoadsafeProfile checkManagement(long userId, String module) throws StorageException {
        RoadsafeProfile profile = checkModule(userId, module);
        if (!profile.isManagement()) {
            throw new SecurityException("Management access required");
        }
        return profile;
    }

}
