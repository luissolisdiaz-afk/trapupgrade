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
package org.traccar.api.resource;

import org.traccar.api.BaseResource;
import org.traccar.database.MediaManager;
import org.traccar.model.Device;
import org.traccar.model.User;
import org.traccar.roadsafe.MaintenanceRecord;
import org.traccar.roadsafe.RoadsafeRoles;
import org.traccar.roadsafe.RoadsafeService;
import org.traccar.storage.StorageException;
import org.traccar.storage.query.Columns;
import org.traccar.storage.query.Condition;
import org.traccar.storage.query.Order;
import org.traccar.storage.query.Request;

import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Date;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;

/**
 * Mantenciones de taller (módulo "mantenciones"): enviar un vehículo al taller, registrar su retorno
 * con lo que se le hizo y el costo, anular, y adjuntar fotos, facturas o informes (PDF).
 * Lo usan el gerente, los supervisores y el administrador, solo sobre los vehículos que ven.
 */
@Path("roadsafe/maintenances")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class MaintenanceRecordResource extends BaseResource {

    public static final String FILES = "files";

    private static final int MAX_FILES = 10;
    private static final long FILE_SIZE_LIMIT = 10_000_000;
    private static final int MAX_RESULTS = 500;
    private static final Set<String> KINDS = Set.of(
            MaintenanceRecord.PREVENTIVE, MaintenanceRecord.CORRECTIVE, MaintenanceRecord.OTHER);
    private static final SecureRandom RANDOM = new SecureRandom();

    @Inject
    private RoadsafeService roadsafeService;

    @Inject
    private MediaManager mediaManager;

    private static String text(String value, int max) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() > max ? trimmed.substring(0, max) : trimmed;
    }

    private void checkWrite() throws StorageException {
        roadsafeService.checkManagement(getUserId(), RoadsafeRoles.MAINTENANCE);
        if (permissionsService.getUser(getUserId()).getReadonly()) {
            throw new SecurityException("Usuario de solo lectura");
        }
    }

    private Device getDevice(long deviceId) throws StorageException {
        Device device = storage.getObject(Device.class, new Request(
                new Columns.All(),
                new Condition.And(
                        new Condition.Equals("id", deviceId),
                        new Condition.Permission(User.class, getUserId(), Device.class))));
        if (device == null && !permissionsService.notAdmin(getUserId())) {
            device = storage.getObject(Device.class, new Request(
                    new Columns.All(), new Condition.Equals("id", deviceId)));
        }
        if (device == null) {
            throw new SecurityException("Vehículo no encontrado o sin acceso");
        }
        return device;
    }

    private MaintenanceRecord getRecord(long id) throws StorageException {
        MaintenanceRecord record = storage.getObject(MaintenanceRecord.class, new Request(
                new Columns.All(), new Condition.Equals("id", id)));
        if (record == null) {
            throw new NotFoundException();
        }
        getDevice(record.getDeviceId());
        return record;
    }

    private Condition visibleDevices(long deviceId) throws StorageException {
        if (deviceId > 0) {
            getDevice(deviceId);
            return new Condition.Equals("deviceId", deviceId);
        }
        if (!permissionsService.notAdmin(getUserId())) {
            return null;
        }
        var devices = storage.getObjects(Device.class, new Request(
                new Columns.Include("id"), new Condition.Permission(User.class, getUserId(), Device.class)));
        Condition condition = null;
        for (Device device : devices) {
            Condition equals = new Condition.Equals("deviceId", device.getId());
            condition = condition == null ? equals : new Condition.Or(condition, equals);
        }
        return condition != null ? condition : new Condition.Equals("deviceId", -1);
    }

    @GET
    public List<MaintenanceRecord> get(
            @QueryParam("deviceId") long deviceId, @QueryParam("status") String status,
            @QueryParam("from") Date from, @QueryParam("to") Date to) throws StorageException {
        roadsafeService.checkManagement(getUserId(), RoadsafeRoles.MAINTENANCE);
        var conditions = new ArrayList<Condition>();
        Condition devices = visibleDevices(deviceId);
        if (devices != null) {
            conditions.add(devices);
        }
        if (status != null && !status.isEmpty()) {
            conditions.add(new Condition.Equals("status", status));
        }
        if (from != null && to != null) {
            conditions.add(new Condition.Between("sentOn", from, to));
        }
        return storage.getObjects(MaintenanceRecord.class, new Request(
                new Columns.All(), Condition.merge(conditions), new Order("sentOn", true, MAX_RESULTS)));
    }

    @Path("{id}")
    @GET
    public MaintenanceRecord getSingle(@PathParam("id") long id) throws StorageException {
        roadsafeService.checkManagement(getUserId(), RoadsafeRoles.MAINTENANCE);
        return getRecord(id);
    }

    /** Envía el vehículo al taller. Un vehículo no puede tener dos ingresos abiertos. */
    @POST
    public MaintenanceRecord add(MaintenanceRecord input) throws StorageException {
        checkWrite();
        Device device = getDevice(input.getDeviceId());
        List<MaintenanceRecord> open = storage.getObjects(MaintenanceRecord.class, new Request(
                new Columns.Include("id"),
                new Condition.And(
                        new Condition.Equals("deviceId", device.getId()),
                        new Condition.Equals("status", MaintenanceRecord.IN_WORKSHOP))));
        if (!open.isEmpty()) {
            throw new IllegalArgumentException("El vehículo ya está en el taller");
        }
        MaintenanceRecord record = new MaintenanceRecord();
        record.setDeviceId(device.getId());
        record.setStatus(MaintenanceRecord.IN_WORKSHOP);
        record.setKind(KINDS.contains(input.getKind()) ? input.getKind() : MaintenanceRecord.PREVENTIVE);
        record.setReason(text(input.getReason(), 500));
        record.setWorkshop(text(input.getWorkshop(), 160));
        record.setSentOn(input.getSentOn() != null ? input.getSentOn() : new Date());
        record.setOdometer(Math.max(0, input.getOdometer()));
        record.setCurrency("CLP");
        record.setCreatedBy(getUserId());
        record.setCreated(new Date());
        record.set(FILES, "");
        record.setId(storage.addObject(record, new Request(new Columns.Exclude("id"))));
        return record;
    }

    /** El vehículo volvió del taller: qué se le hizo (obligatorio), fecha, costo y kilometraje. */
    @Path("{id}/complete")
    @POST
    public MaintenanceRecord complete(@PathParam("id") long id, MaintenanceRecord input) throws StorageException {
        checkWrite();
        MaintenanceRecord record = getRecord(id);
        if (!MaintenanceRecord.IN_WORKSHOP.equals(record.getStatus())) {
            throw new IllegalArgumentException("La mantención ya no está en el taller");
        }
        String description = text(input.getDescription(), 4000);
        if (description == null) {
            throw new IllegalArgumentException("Indica qué se le hizo al vehículo");
        }
        Date returnedOn = input.getReturnedOn() != null ? input.getReturnedOn() : new Date();
        if (returnedOn.before(record.getSentOn())) {
            throw new IllegalArgumentException("La fecha de retorno es anterior al envío");
        }
        record.setStatus(MaintenanceRecord.COMPLETED);
        record.setDescription(description);
        record.setReturnedOn(returnedOn);
        if (input.getWorkshop() != null) {
            record.setWorkshop(text(input.getWorkshop(), 160));
        }
        if (input.getOdometer() > 0) {
            record.setOdometer(input.getOdometer());
        }
        record.setCost(Math.max(0, input.getCost()));
        record.setCompletedBy(getUserId());
        record.setCompletedAt(new Date());
        storage.updateObject(record, new Request(
                new Columns.Include("status", "description", "returnedOn", "workshop", "odometer", "cost",
                        "completedBy", "completedAt"),
                new Condition.Equals("id", record.getId())));
        return record;
    }

    /** Se envió por error: se anula sin borrarla. */
    @Path("{id}/cancel")
    @POST
    public MaintenanceRecord cancel(@PathParam("id") long id) throws StorageException {
        checkWrite();
        MaintenanceRecord record = getRecord(id);
        if (!MaintenanceRecord.IN_WORKSHOP.equals(record.getStatus())) {
            throw new IllegalArgumentException("Solo se anula una mantención que está en el taller");
        }
        record.setStatus(MaintenanceRecord.CANCELLED);
        record.setCompletedBy(getUserId());
        record.setCompletedAt(new Date());
        storage.updateObject(record, new Request(
                new Columns.Include("status", "completedBy", "completedAt"),
                new Condition.Equals("id", record.getId())));
        return record;
    }

    private static String fileExtension(String type) {
        if (type == null) {
            throw new IllegalArgumentException("Tipo de archivo no permitido");
        }
        return switch (type.split(";")[0].trim().toLowerCase()) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            case "application/pdf" -> "pdf";
            default -> throw new IllegalArgumentException("Solo se aceptan fotos (JPG, PNG, WEBP) o PDF");
        };
    }

    /**
     * Adjunta una foto, factura o informe. El archivo queda en la carpeta de medios del vehículo
     * (mantenciones/) y se ve en /api/media/{uniqueId}/mantenciones/..., con el mismo control de acceso.
     */
    @Path("{id}/files")
    @POST
    @Consumes({"image/jpeg", "image/png", "image/webp", "application/pdf"})
    public MaintenanceRecord addFile(
            @PathParam("id") long id, File file,
            @HeaderParam(HttpHeaders.CONTENT_TYPE) String type) throws StorageException, IOException {
        checkWrite();
        MaintenanceRecord record = getRecord(id);
        if (MaintenanceRecord.CANCELLED.equals(record.getStatus())) {
            throw new IllegalArgumentException("La mantención está anulada");
        }
        List<String> files = new ArrayList<>(fileList(record));
        if (files.size() >= MAX_FILES) {
            throw new IllegalArgumentException("Máximo " + MAX_FILES + " archivos por mantención");
        }
        if (file.length() > FILE_SIZE_LIMIT) {
            throw new IllegalArgumentException("El archivo supera los 10 MB");
        }
        String extension = fileExtension(type);
        byte[] random = new byte[8];
        RANDOM.nextBytes(random);
        String name = "mantenciones/" + record.getId() + "-" + HexFormat.of().formatHex(random);
        Device device = getDevice(record.getDeviceId());
        try (var input = new FileInputStream(file);
                var output = mediaManager.createFileStream(device.getUniqueId(), name, extension)) {
            input.transferTo(output);
        }
        files.add(name + "." + extension);
        record.set(FILES, String.join(",", files));
        storage.updateObject(record, new Request(
                new Columns.Include("attributes"), new Condition.Equals("id", record.getId())));
        return record;
    }

    public static List<String> fileList(MaintenanceRecord record) {
        String value = record.getString(FILES);
        if (value == null || value.isEmpty()) {
            return List.of();
        }
        return List.of(value.split(","));
    }

}
