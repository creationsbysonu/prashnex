-- Fixed-form test sections: pin the exact questions a section is composed of.
ALTER TABLE "test_sections" ADD COLUMN "questionIds" UUID[] DEFAULT ARRAY[]::UUID[];
