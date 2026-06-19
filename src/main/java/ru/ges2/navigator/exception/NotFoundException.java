package ru.ges2.navigator.exception;

/**
 * Исключение «ресурс не найден» (отдаётся клиенту как HTTP 404).
 */
public class NotFoundException extends RuntimeException {

    /**
     * @param message описание отсутствующего ресурса
     */
    public NotFoundException(String message) {
        super(message);
    }
}
