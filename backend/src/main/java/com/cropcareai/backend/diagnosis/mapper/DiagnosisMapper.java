package com.cropcareai.backend.diagnosis.mapper;

import com.cropcareai.backend.diagnosis.model.DiagnosisHistory;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface DiagnosisMapper {
    DiagnosisHistory findById(@Param("id") Long id);
    List<DiagnosisHistory> findByUserId(@Param("userId") Long userId);
    List<DiagnosisHistory> findAll();
    int insert(DiagnosisHistory diagnosisHistory);
    int update(DiagnosisHistory diagnosisHistory);
    int deleteById(@Param("id") Long id);
}
