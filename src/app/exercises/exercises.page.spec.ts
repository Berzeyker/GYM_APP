import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ExercisesPage } from './exercises.page';
import { GymApiService } from '../services/gym-api.service';

describe('ExercisesPage', () => {
  let component: ExercisesPage;
  let fixture: ComponentFixture<ExercisesPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExercisesPage],
      providers: [
        {
          provide: GymApiService,
          useValue: {
            getCatalogMeta: () => of({ bodyParts: [], equipment: [], categories: [], count: 0 }),
            searchCatalog: () => of({ total: 0, exercises: [] }),
            exerciseImageUrl: () => '',
            exerciseClipUrl: () => '',
            getExerciseStats: async () => ({ sessions: [], best: null, last: null, totalVolume: 0 }),
            getRoutines: async () => ({ routines: [], week: {} }),
            updateRoutine: async () => ({ routine: {} }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExercisesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
