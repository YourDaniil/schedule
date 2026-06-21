package com.example.schedule.controller;

import com.example.schedule.model.Lesson;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/schedule")
@CrossOrigin(origins = "*", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE})
public class ScheduleController {

    private final String DATA_FILE_PATH = "data.json";
    private final ObjectMapper objectMapper = new ObjectMapper();

    private List<Lesson> readData() {
        File file = new File(DATA_FILE_PATH);
        if (!file.exists()) {
            try {
                objectMapper.writeValue(file, new ArrayList<>());
                return new ArrayList<>();
            } catch (IOException e) {
                e.printStackTrace();
                return new ArrayList<>();
            }
        }
        try {
            return objectMapper.readValue(file, new TypeReference<List<Lesson>>() {});
        } catch (IOException e) {
            e.printStackTrace();
            return new ArrayList<>();
        }
    }

    private boolean writeData(List<Lesson> data) {
        try {
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(new File(DATA_FILE_PATH), data);
            return true;
        } catch (IOException e) {
            e.printStackTrace();
            return false;
        }
    }

    @GetMapping
    public List<Lesson> getAllLessons() {
        return readData();
    }

    @PostMapping
    public ResponseEntity<Lesson> createLesson(@RequestBody Lesson newLesson) {
        List<Lesson> data = readData();
        int maxId = 0;
        for (Lesson item : data) {
            if (item.getId() > maxId) {
                maxId = item.getId();
            }
        }
        newLesson.setId(maxId + 1);

        data.add(newLesson);
        if (writeData(data)) {
            return new ResponseEntity<>(newLesson, HttpStatus.CREATED);
        } else {
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Lesson> updateLesson(@PathVariable Integer id, @RequestBody Lesson updatedLesson) {
        List<Lesson> data = readData();
        int index = -1;
        for (int i = 0; i < data.size(); i++) {
            if (data.get(i).getId().equals(id)) {
                index = i;
                break;
            }
        }

        if (index == -1) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        Lesson existing = data.get(index);
        if (updatedLesson.getTitle() != null) existing.setTitle(updatedLesson.getTitle());
        if (updatedLesson.getType() != null) existing.setType(updatedLesson.getType());
        if (updatedLesson.getTeacher() != null) existing.setTeacher(updatedLesson.getTeacher());
        if (updatedLesson.getRoom() != null) existing.setRoom(updatedLesson.getRoom());
        if (updatedLesson.getDate() != null) existing.setDate(updatedLesson.getDate());
        if (updatedLesson.getTime() != null) existing.setTime(updatedLesson.getTime());
        if (updatedLesson.getStatus() != null) existing.setStatus(updatedLesson.getStatus());

        if (writeData(data)) {
            return new ResponseEntity<>(existing, HttpStatus.OK);
        } else {
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteLesson(@PathVariable Integer id) {
        List<Lesson> data = readData();
        boolean removed = data.removeIf(item -> item.getId().equals(id));

        if (!removed) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        if (writeData(data)) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Занятие удалено");
            return new ResponseEntity<>(response, HttpStatus.OK);
        } else {
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
