package com.gamevault.health;

import java.sql.SQLException;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
public class ReadinessController {
    private final DataSource database;

    public ReadinessController(DataSource database) { this.database = database; }

    @GetMapping("/api/ready")
    public ResponseEntity<Map<String, String>> ready() {
        try (var connection = database.getConnection()) {
            if (connection.isValid(2)) return ResponseEntity.ok(Map.of("status", "ready"));
        } catch (SQLException unavailable) {
            return notReady();
        }
        return notReady();
    }

    private ResponseEntity<Map<String, String>> notReady() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "unavailable"));
    }
}
