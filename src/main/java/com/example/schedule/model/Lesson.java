package com.example.schedule.model;

public class Lesson {
    private Integer id;
    private String title;
    private String type;
    private String teacher;
    private String room;
    private String date;
    private String time;
    private String status;

    public Lesson() {
    }

    public Lesson(Integer id, String title, String type, String teacher, String room, String date, String time, String status, String notes) {
        this.id = id;
        this.title = title;
        this.type = type;
        this.teacher = teacher;
        this.room = room;
        this.date = date;
        this.time = time;
        this.status = status;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getTeacher() {
        return teacher;
    }

    public void setTeacher(String teacher) {
        this.teacher = teacher;
    }

    public String getRoom() {
        return room;
    }

    public void setRoom(String room) {
        this.room = room;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public String getTime() {
        return time;
    }

    public void setTime(String time) {
        this.time = time;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

}
