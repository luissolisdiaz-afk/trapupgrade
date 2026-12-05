package org.traccar.roadsafe;

import org.junit.jupiter.api.Test;
import org.traccar.model.AttributeMap;
import org.traccar.model.ManagedUser;
import org.traccar.model.Permission;
import org.traccar.model.User;
import org.traccar.storage.Storage;
import org.traccar.storage.query.Condition;
import org.traccar.storage.query.Request;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

public class RoadsafeServiceTest {

    private static User user(long id, Map<String, Object> attributes) {
        User user = new User();
        user.setId(id);
        user.setName("Usuario " + id);
        user.setAttributes(new AttributeMap(attributes));
        return user;
    }

    private static RoadsafeService service(Map<Long, User> users, List<Permission> managers) throws Exception {
        Storage storage = mock(Storage.class);
        when(storage.getObject(any(), any(Request.class))).thenAnswer(invocation -> {
            Request request = invocation.getArgument(1);
            Condition.Equals condition = (Condition.Equals) request.getCondition();
            return users.get((Long) condition.getValue());
        });
        when(storage.getPermissions(anyList())).thenReturn(managers);
        return new RoadsafeService(storage);
    }

    @Test
    public void testRoles() {
        assertTrue(RoadsafeRoles.isTeamRole("supervisor"));
        assertTrue(RoadsafeRoles.isTeamRole("conductor"));
        assertFalse(RoadsafeRoles.isTeamRole("gerente"));
        assertFalse(RoadsafeRoles.isTeamRole(null));
        assertTrue(RoadsafeRoles.hasModule(user(1, Map.of("modulo.gastos", "true")), RoadsafeRoles.EXPENSES));
        assertFalse(RoadsafeRoles.hasModule(user(1, Map.of("modulo.gastos", false)), RoadsafeRoles.EXPENSES));
    }

    @Test
    public void testProfiles() throws Exception {
        User manager = user(1, Map.of("modulo.mantenciones", true, "modulo.empresa", "Transportes Sur"));
        User driver = user(2, Map.of("roadsafe.rol", "conductor"));
        User particular = user(3, Map.of());
        var managed = new Permission(User.class, 1, ManagedUser.class, 2);
        RoadsafeService service = service(Map.of(1L, manager, 2L, driver, 3L, particular), List.of(managed));

        RoadsafeProfile managerProfile = service.getProfile(1);
        assertEquals("gerente", managerProfile.role());
        assertEquals("Transportes Sur", managerProfile.company());
        assertEquals(List.of("mantenciones"), managerProfile.modules());

        RoadsafeProfile driverProfile = service.getProfile(2);
        assertEquals("conductor", driverProfile.role());
        assertEquals(1, driverProfile.companyId());
        assertTrue(driverProfile.hasModule("mantenciones"));
        assertFalse(driverProfile.isManagement());
        assertThrows(SecurityException.class, () -> service.checkManagement(2, "mantenciones"));

        RoadsafeProfile particularProfile = service(Map.of(3L, particular), List.of()).getProfile(3);
        assertNull(particularProfile.role());
        assertThrows(SecurityException.class, () -> service.checkModule(3, "mantenciones"));
    }

}
