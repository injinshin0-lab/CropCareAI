package com.cropcareai.backend.knowledge.mapper;

import com.cropcareai.backend.knowledge.model.KnowledgeDocument;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface KnowledgeDocumentMapper {
    KnowledgeDocument findById(@Param("id") Long id);
    List<KnowledgeDocument> findAll();
    List<KnowledgeDocument> findRelevant(@Param("cropName") String cropName, @Param("diseaseName") String diseaseName, @Param("limit") int limit);
    int insert(KnowledgeDocument knowledgeDocument);
    int update(KnowledgeDocument knowledgeDocument);
    int deleteById(@Param("id") Long id);
}
