import React, { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    closestCenter,
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    KeyboardSensor,
    PointerSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors
} from '@dnd-kit/core';
import { Alert, Badge, Button, Card, Container, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import './PositionPage.css';

type InterviewStep = {
    id: number;
    name: string;
    orderIndex: number;
};

type PositionCandidate = {
    id: number;
    applicationId: number;
    fullName: string;
    currentInterviewStepId: number;
    currentInterviewStep: string;
    averageScore: number;
};

type PositionInterviewFlowResponse = {
    interviewFlow?: {
        positionName?: string;
        interviewFlow?: {
            interviewSteps?: InterviewStep[];
        };
    };
};

type CandidateCardProps = {
    candidate: PositionCandidate;
    disabled?: boolean;
};

type KanbanColumnProps = {
    step: InterviewStep;
    candidates: PositionCandidate[];
    updatingApplicationIds: number[];
};

const API_BASE_URL = 'http://localhost:3010';

const CandidateContent: React.FC<{ candidate: PositionCandidate; updating?: boolean }> = ({ candidate, updating }) => (
    <>
        <Card.Body>
            <Card.Title className="position-candidate-name">{candidate.fullName}</Card.Title>
            <Card.Text className="mb-0 text-muted">
                Puntuacion media: {candidate.averageScore.toFixed(1)}
            </Card.Text>
            {updating && (
                <span className="position-candidate-saving">
                    <Spinner animation="border" size="sm" /> Guardando...
                </span>
            )}
        </Card.Body>
    </>
);

const CandidateCard: React.FC<CandidateCardProps> = ({ candidate, disabled = false }) => {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: `application-${candidate.applicationId}`,
        disabled
    });
    const style: CSSProperties | undefined = transform && !isDragging
        ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
        : undefined;

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            className={`position-candidate-wrapper ${isDragging ? 'is-dragging' : ''}`}
        >
            <Card className={`position-candidate-card shadow-sm ${disabled ? 'is-updating' : ''}`}>
                <CandidateContent candidate={candidate} updating={disabled} />
            </Card>
        </div>
    );
};

const KanbanColumn: React.FC<KanbanColumnProps> = ({ step, candidates, updatingApplicationIds }) => {
    const { setNodeRef, isOver } = useDroppable({ id: `step-${step.id}` });

    return (
        <section className="position-column" aria-label={step.name}>
            <div className="position-column-header">
                <h2>{step.name}</h2>
                <Badge bg="secondary">{candidates.length}</Badge>
            </div>
            <div
                ref={setNodeRef}
                className={`position-column-dropzone ${isOver ? 'is-over' : ''}`}
            >
                {candidates.length === 0 && (
                    <div className="position-column-empty">
                        <p className="mb-1">Sin candidatos</p>
                        <small>Arrastra una tarjeta aqui</small>
                    </div>
                )}
                {candidates.map((candidate) => (
                    <CandidateCard
                        key={candidate.applicationId}
                        candidate={candidate}
                        disabled={updatingApplicationIds.includes(candidate.applicationId)}
                    />
                ))}
            </div>
        </section>
    );
};

const PositionPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [title, setTitle] = useState('');
    const [steps, setSteps] = useState<InterviewStep[]>([]);
    const [candidates, setCandidates] = useState<PositionCandidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [moveError, setMoveError] = useState('');
    const [activeApplicationId, setActiveApplicationId] = useState<number | null>(null);
    const [updatingApplicationIds, setUpdatingApplicationIds] = useState<number[]>([]);
    const mountedRef = useRef(true);
    const loadControllerRef = useRef<AbortController | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor)
    );

    const loadPosition = useCallback(async (positionId: string) => {
        loadControllerRef.current?.abort();
        const controller = new AbortController();
        loadControllerRef.current = controller;
        setLoading(true);
        setError('');
        setMoveError('');

        try {
            const [flowResponse, candidatesResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/positions/${positionId}/interviewFlow`, { signal: controller.signal }),
                fetch(`${API_BASE_URL}/positions/${positionId}/candidates`, { signal: controller.signal })
            ]);

            if (!flowResponse.ok || !candidatesResponse.ok) {
                throw new Error('No fue posible cargar la posicion.');
            }

            const flowData: PositionInterviewFlowResponse = await flowResponse.json();
            const candidateData: PositionCandidate[] = await candidatesResponse.json();
            const positionTitle = flowData.interviewFlow?.positionName;
            const interviewSteps = flowData.interviewFlow?.interviewFlow?.interviewSteps;

            if (!positionTitle || !interviewSteps) {
                throw new Error('La posicion no tiene un flujo de entrevista disponible.');
            }

            if (mountedRef.current && !controller.signal.aborted) {
                setTitle(positionTitle);
                setSteps([...interviewSteps].sort((a, b) => a.orderIndex - b.orderIndex));
                setCandidates(candidateData);
            }
        } catch (loadError) {
            if (controller.signal.aborted) {
                return;
            }
            if (mountedRef.current) {
                setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar la posicion.');
            }
        } finally {
            if (mountedRef.current && !controller.signal.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;

        if (!id) {
            setError('No se encontro la posicion solicitada.');
            setLoading(false);
        } else {
            loadPosition(id);
        }

        return () => {
            mountedRef.current = false;
            loadControllerRef.current?.abort();
        };
    }, [id, loadPosition]);

    const candidatesByStep = useMemo(() => {
        return steps.reduce<Record<number, PositionCandidate[]>>((grouped, step) => {
            grouped[step.id] = candidates.filter((candidate) => candidate.currentInterviewStepId === step.id);
            return grouped;
        }, {});
    }, [candidates, steps]);

    const activeCandidate = candidates.find((candidate) => candidate.applicationId === activeApplicationId);
    const candidatesWithoutStage = candidates.filter((candidate) => (
        !steps.some((step) => step.id === candidate.currentInterviewStepId)
    ));
    const hasSteps = steps.length > 0;
    const hasCandidates = candidates.length > 0;

    const retryLoad = () => {
        if (id) {
            loadPosition(id);
        }
    };

    const handleDragStart = (event: DragStartEvent) => {
        const applicationId = Number(String(event.active.id).replace('application-', ''));
        setActiveApplicationId(applicationId);
        setMoveError('');
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        setActiveApplicationId(null);

        if (!event.over) {
            return;
        }

        const applicationId = Number(String(event.active.id).replace('application-', ''));
        const targetStepId = Number(String(event.over.id).replace('step-', ''));
        const candidate = candidates.find((item) => item.applicationId === applicationId);
        const targetStep = steps.find((step) => step.id === targetStepId);

        if (!candidate || !targetStep || candidate.currentInterviewStepId === targetStepId) {
            return;
        }

        const previousStepId = candidate.currentInterviewStepId;
        const previousStepName = candidate.currentInterviewStep;

        setCandidates((currentCandidates) => currentCandidates.map((currentCandidate) => (
            currentCandidate.applicationId === candidate.applicationId
                ? {
                    ...currentCandidate,
                    currentInterviewStepId: targetStep.id,
                    currentInterviewStep: targetStep.name
                }
                : currentCandidate
        )));
        setUpdatingApplicationIds((currentIds) => [...currentIds, candidate.applicationId]);

        try {
            const response = await fetch(`${API_BASE_URL}/candidates/${candidate.id}/stage`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    applicationId: candidate.applicationId,
                    currentInterviewStep: targetStep.id
                })
            });

            if (!response.ok) {
                throw new Error('No fue posible actualizar la etapa del candidato.');
            }
        } catch (updateError) {
            if (!mountedRef.current) {
                return;
            }
            setCandidates((currentCandidates) => currentCandidates.map((currentCandidate) => (
                currentCandidate.applicationId === candidate.applicationId
                    ? {
                        ...currentCandidate,
                        currentInterviewStepId: previousStepId,
                        currentInterviewStep: previousStepName
                    }
                    : currentCandidate
            )));
            setMoveError(updateError instanceof Error ? updateError.message : 'No fue posible actualizar la etapa del candidato.');
        } finally {
            if (mountedRef.current) {
                setUpdatingApplicationIds((currentIds) => currentIds.filter((currentId) => currentId !== candidate.applicationId));
            }
        }
    };

    return (
        <Container fluid className="position-page py-4 px-3 px-md-4">
            <header className="position-page-header mb-4">
                <Link to="/positions">
                    <Button variant="outline-secondary">
                        Volver
                    </Button>
                </Link>
                {!loading && !error && (
                    <div className="position-page-heading">
                        <h1 className="mb-1">{title}</h1>
                        <p className="text-muted mb-0">Proceso de seleccion por etapas</p>
                    </div>
                )}
            </header>

            {loading && (
                <Card className="position-state-card shadow-sm">
                    <Card.Body className="text-center">
                        <Spinner animation="border" role="status" variant="primary" />
                        <p className="mt-3 mb-1 fw-semibold">Cargando posicion</p>
                        <p className="text-muted mb-0">Preparando etapas y candidatos...</p>
                    </Card.Body>
                </Card>
            )}

            {error && (
                <Alert variant="danger" className="position-error-alert shadow-sm">
                    <Alert.Heading>No se pudo mostrar el proceso</Alert.Heading>
                    <p>{error}</p>
                    {id && (
                        <Button variant="outline-danger" size="sm" onClick={retryLoad}>
                            Reintentar
                        </Button>
                    )}
                </Alert>
            )}

            {!loading && !error && (
                <>
                    {moveError && (
                        <Alert variant="danger" dismissible onClose={() => setMoveError('')} className="shadow-sm">
                            <strong>No se guardo el movimiento.</strong> {moveError} El candidato regreso a su etapa anterior.
                        </Alert>
                    )}
                    {!hasSteps && (
                        <Alert variant="warning" className="position-empty-alert text-center shadow-sm">
                            <h2 className="h5 mb-2">Esta posicion no tiene etapas configuradas</h2>
                            <p className="mb-0">Configura un flujo de entrevista para visualizar el proceso.</p>
                        </Alert>
                    )}
                    {hasSteps && !hasCandidates && (
                        <Alert variant="light" className="position-empty-alert text-center shadow-sm">
                            <h2 className="h5 mb-2">No hay candidatos en esta posicion</h2>
                            <p className="text-muted mb-0">Las etapas estan disponibles para recibir candidatos.</p>
                        </Alert>
                    )}
                    {hasSteps && (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                            onDragCancel={() => setActiveApplicationId(null)}
                        >
                            {candidatesWithoutStage.length > 0 && (
                                <section className="position-unassigned shadow-sm">
                                    <div className="position-column-header">
                                        <h2>Etapa no disponible</h2>
                                        <Badge bg="warning" text="dark">{candidatesWithoutStage.length}</Badge>
                                    </div>
                                    <div className="position-column-dropzone">
                                        <Alert variant="warning" className="small py-2">
                                            Mueve estos candidatos a una etapa valida del flujo.
                                        </Alert>
                                        {candidatesWithoutStage.map((candidate) => (
                                            <CandidateCard
                                                key={candidate.applicationId}
                                                candidate={candidate}
                                                disabled={updatingApplicationIds.includes(candidate.applicationId)}
                                            />
                                        ))}
                                    </div>
                                </section>
                            )}
                            <div className={`position-board ${!hasCandidates ? 'is-empty' : ''}`}>
                                {steps.map((step) => (
                                    <KanbanColumn
                                        key={step.id}
                                        step={step}
                                        candidates={candidatesByStep[step.id] || []}
                                        updatingApplicationIds={updatingApplicationIds}
                                    />
                                ))}
                            </div>
                            <DragOverlay>
                                {activeCandidate ? (
                                    <Card className="position-candidate-card position-candidate-overlay shadow">
                                        <CandidateContent candidate={activeCandidate} />
                                    </Card>
                                ) : null}
                            </DragOverlay>
                        </DndContext>
                    )}
                </>
            )}
        </Container>
    );
};

export default PositionPage;
