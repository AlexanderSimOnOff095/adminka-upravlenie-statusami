package ru.lk.demo;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

/** In-memory fixture data. The local facade makes no calls to the external MessApp service. */
final class AppealStore {
    record Option(String id, String label) {}
    record View(String id, String type, String number, Option status, Option dossierState,
                Option activity, int version) {}
    record Choice(int transitionId, String statusId, String dossierStateId, String activityId) {}
    record Options(List<Option> statuses, List<Option> dossierStates, List<Option> activities,
                   List<Choice> transitions) {}
    record Change(String statusId, String dossierStateId, String activityId, int version) {}

    static final class Problem extends RuntimeException {
        final int status;
        final String code;

        Problem(int status, String code, String message) {
            super(message);
            this.status = status;
            this.code = code;
        }
    }

    private record Stage(int transitionId, Option status, Option dossierState, Option activity) {
        Choice choice() {
            return new Choice(transitionId, status.id(), dossierState.id(), activity.id());
        }

        boolean matches(Change change) {
            return status.id().equals(change.statusId()) && dossierState.id().equals(change.dossierStateId())
                    && activity.id().equals(change.activityId());
        }
    }

    private static final Option REVIEW = new Option("UNDER_REVIEW", "На рассмотрении");
    private static final Option IN_PROGRESS = new Option("IN_PROGRESS", "В работе");
    private static final Option INTAKE = new Option("INTAKE", "Приём документов");
    private static final Option DOCUMENT_CHECK = new Option("DOCUMENT_CHECK", "Проверка документов");
    private static final Stage RECEIVED = new Stage(101, new Option("SENDED", "Отправлено"),
            new Option("OPEN", "Открыто"), INTAKE);
    private static final Stage CHECKING = new Stage(102, REVIEW, IN_PROGRESS, DOCUMENT_CHECK);
    private static final Stage CLOSED = new Stage(103, new Option("PUBLISHED", "Опубликовано"),
            new Option("CLOSED", "Закрыто"), new Option("ARCHIVE", "Архивирование"));
    private static final Stage CORRECTION = new Stage(104, new Option("NEEDS_REVISION", "На доработке"),
            new Option("REVISION", "На доработке"), new Option("CORRECT", "Внесение исправлений"));
    private static final Stage INTAKE_IN_REVIEW = new Stage(105, REVIEW, IN_PROGRESS, INTAKE);
    private static final Stage ADDITIONAL_REVIEW = new Stage(106, REVIEW,
            new Option("ADDITIONAL_REVIEW", "Дополнительная проверка"), DOCUMENT_CHECK);
    private static final List<Stage> STAGES = List.of(
            RECEIVED, CHECKING, CLOSED, CORRECTION, INTAKE_IN_REVIEW, ADDITIONAL_REVIEW);

    private final Map<String, Entry> entries = Map.of(
            "10482", new Entry("10482", "Заявка", "З-10482", CHECKING),
            "20715", new Entry("20715", "Ходатайство", "Х-20715", RECEIVED),
            "31006", new Entry("31006", "Заявка", "З-31006", CLOSED)
    );

    Entry lookup(String id) {
        var entry = entries.get(id);
        if (entry == null) {
            throw new Problem(404, "NOT_FOUND", "Заявка или ходатайство не найдены");
        }
        return entry;
    }

    static final class Entry {
        private final String id;
        private final String type;
        private final String number;
        private Stage current;
        private int version = 1;

        Entry(String id, String type, String number, Stage current) {
            this.id = id;
            this.type = type;
            this.number = number;
            this.current = current;
        }

        synchronized View view() {
            return new View(id, type, number, current.status(), current.dossierState(), current.activity(), version);
        }

        private List<Stage> targets() {
            return current.equals(CLOSED) ? List.of() : STAGES.stream().filter(s -> !s.equals(current)).toList();
        }

        synchronized Options options() {
            var displayed = current.equals(CLOSED) ? List.of(current) : STAGES;
            return new Options(distinct(displayed, Stage::status), distinct(displayed, Stage::dossierState),
                    distinct(displayed, Stage::activity), targets().stream().map(Stage::choice).toList());
        }

        private static List<Option> distinct(List<Stage> stages, Function<Stage, Option> field) {
            return stages.stream().map(field).distinct().toList();
        }

        synchronized View apply(Change change) {
            if (version != change.version()) {
                throw new Problem(409, "VERSION_CONFLICT", "Состояние уже изменено. Загрузите карточку повторно");
            }
            if (current.matches(change)) {
                return view();
            }
            var next = targets().stream().filter(stage -> stage.matches(change)).findFirst()
                    .orElseThrow(() -> new Problem(422, "INVALID_OPTION", "Для выбранных значений нет доступного перехода"));
            current = next;
            version++;
            return view();
        }
    }
}
