import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SearchHelpComponent } from './search-help.component';

describe('SearchHelpComponent', () => {
  let component: SearchHelpComponent;
  let fixture: ComponentFixture<SearchHelpComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchHelpComponent]
    });
    fixture = TestBed.createComponent(SearchHelpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
