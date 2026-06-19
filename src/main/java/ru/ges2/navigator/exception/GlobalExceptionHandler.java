package ru.ges2.navigator.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Глобальный обработчик ошибок REST API.
 *
 * <p>Преобразует исключения в корректные HTTP-коды и тело в формате
 * {@link ProblemDetail} (RFC 7807).</p>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Ресурс не найден → 404.
     *
     * @param ex исключение
     * @return тело ответа
     */
    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail handleNotFound(NotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setTitle("Ресурс не найден");
        return pd;
    }

    /**
     * Некорректные аргументы (например, нарушение бизнес-правил маршрута) → 400.
     *
     * @param ex исключение
     * @return тело ответа
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleBadRequest(IllegalArgumentException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        pd.setTitle("Некорректный запрос");
        return pd;
    }

    /**
     * Ошибка валидации тела запроса → 400.
     *
     * @param ex исключение
     * @return тело ответа
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b)
                .orElse("Ошибка валидации");
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        pd.setTitle("Ошибка валидации");
        return pd;
    }
}
